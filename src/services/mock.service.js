import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';
import { MockRepository } from '../repositories/mock.repository.js';
import { USER_ROLES, ORDER_STATUS, ORDER_PRIORITY, DELIVERY_STATUS, DEFAULTS } from '../constants/index.js';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES as C } from '../errors/error-dictionary.js';
import { InvalidMockQuantityError, MockGenerationError, MockSeedError } from '../errors/domain-errors.js';
const pick = obj => faker.helpers.arrayElement(Object.values(obj));
const newId = () => faker.database.mongodbObjectId();
const deliveryByOrder = Object.freeze({
  [ORDER_STATUS.PENDING]: DELIVERY_STATUS.PENDING,
  [ORDER_STATUS.CONFIRMED]: DELIVERY_STATUS.ASSIGNED,
  [ORDER_STATUS.PREPARING]: DELIVERY_STATUS.PICKED_UP,
  [ORDER_STATUS.IN_TRANSIT]: DELIVERY_STATUS.IN_TRANSIT,
  [ORDER_STATUS.DELIVERED]: DELIVERY_STATUS.DELIVERED,
  [ORDER_STATUS.CANCELLED]: DELIVERY_STATUS.FAILED
});
export class MockService {
  constructor(repository = new MockRepository()) { this.repository = repository; }
  validateQty(raw) {
    if (raw !== undefined && !((typeof raw === 'string' && /^\d+$/.test(raw)) || typeof raw === 'number')) throw new InvalidMockQuantityError();
    const qty = raw === undefined ? DEFAULTS.MOCK_QTY : Number(raw);
    if (!Number.isInteger(qty) || qty < 1 || qty > DEFAULTS.MAX_MOCK_QTY) throw new InvalidMockQuantityError();
    return qty;
  }
  makeUser(role) {
    const firstName = faker.person.firstName(), lastName = faker.person.lastName();
    return { _id: newId(), firstName, lastName, email: `mock.${newId()}@example.test`, password: 'ShipNow123!', role, isActive: true, createdAt: new Date() };
  }
  makeBundle(qty, courierQty = Math.max(1, Math.ceil(qty / 3))) {
    const customers = Array.from({ length: qty }, () => this.makeUser(USER_ROLES.USER));
    const couriers = Array.from({ length: courierQty }, () => this.makeUser(USER_ROLES.COURIER));
    const orders = customers.map((customer, i) => {
      const items = Array.from({ length: faker.number.int({ min: 1, max: 3 }) }, () => ({ product: null, name: faker.commerce.productName(), quantity: faker.number.int({ min: 1, max: 4 }), unitPrice: Number(faker.commerce.price({ min: 500, max: 50000, dec: 2 })) }));
      return { _id: newId(), customer: customer._id, courier: couriers[i % couriers.length]._id, items, total: Number(items.reduce((s, x) => s + x.quantity*x.unitPrice, 0).toFixed(2)), status: pick(ORDER_STATUS), priority: pick(ORDER_PRIORITY), deliveryAddress: faker.location.streetAddress({ useFullAddress: true }), createdAt: new Date() };
    });
    const deliveries = orders.map(order => ({ _id: newId(), order: order._id, courier: order.courier, trackingCode: `SN-${faker.string.alphanumeric(10).toUpperCase()}`, status: deliveryByOrder[order.status], estimatedDeliveryAt: faker.date.soon({ days: 5 }), deliveredAt: order.status === ORDER_STATUS.DELIVERED ? new Date() : null, createdAt: new Date() }));
    return { customers, couriers, users: [...customers, ...couriers], orders, deliveries };
  }
  generateBundle(qty, courierQty) {
    try { return this.makeBundle(qty, courierQty); }
    catch (error) { throw new MockGenerationError(error); }
  }
  async generate(resource, rawQty) {
    const qty = this.validateQty(rawQty);
    if (!['users', 'couriers', 'orders', 'deliveries', 'all'].includes(resource)) throw new AppError(C.MOCK_RESOURCE_NOT_FOUND);
    const b = this.generateBundle(qty, resource === 'couriers' ? qty : undefined);
    switch (resource) {
      case 'users': return b.customers.map(({ password, ...u }) => u);
      case 'couriers': return b.couriers.map(({ password, ...u }) => u);
      case 'orders': return b.orders;
      case 'deliveries': return b.deliveries;
      case 'all': return { users: b.customers.map(({ password, ...u }) => u), couriers: b.couriers.map(({ password, ...u }) => u), orders: b.orders, deliveries: b.deliveries };
      default: throw new AppError(C.MOCK_RESOURCE_NOT_FOUND);
    }
  }
  async seed(rawQty) {
    const qty = this.validateQty(rawQty);
    const b = this.generateBundle(qty);
    let users;
    try {
      const passwordHash = await bcrypt.hash('ShipNow123!', 10);
      users = b.users.map(({ password, ...u }) => ({ ...u, password: passwordHash }));
    } catch (error) { throw new MockGenerationError(error); }
    let counts;
    try {
      counts = await this.repository.insertSeedData({ users, orders: b.orders, deliveries: b.deliveries });
    } catch (error) {
      throw new MockSeedError(error);
    }
    return { insertados: counts.users + counts.orders + counts.deliveries, colecciones: counts, cantidadPorTipo: qty, credencialesDemo: { password: 'ShipNow123!' } };
  }
  async counts() { return this.repository.getCounts(); }
}
