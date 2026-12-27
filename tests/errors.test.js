import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { ERROR_DICTIONARY as D, ERROR_CODES as C } from '../src/errors/error-dictionary.js';
import { normalizeError } from '../src/errors/normalize-error.js';
import { UserRepository } from '../src/repositories/user.repository.js';
import { ProductRepository } from '../src/repositories/product.repository.js';
import { OrderRepository } from '../src/repositories/order.repository.js';
import { MockRepository } from '../src/repositories/mock.repository.js';
import { MockService } from '../src/services/mock.service.js';
import { USER_ROLES, ORDER_STATUS, ORDER_PRIORITY, DELIVERY_STATUS } from '../src/constants/index.js';
import { User } from '../src/models/user.model.js';
import { Order } from '../src/models/order.model.js';
import { Delivery } from '../src/models/delivery.model.js';

let server, base;
const id = '0123456789abcdef01234567';
before(async () => {
  await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => { await new Promise(resolve => server.close(resolve)); });

async function expectError(path, code, options = {}) {
  const response = await fetch(base + path, options);
  const body = await response.json();
  assert.equal(response.status, D[code].status);
  assert.deepEqual(Object.keys(body).sort(), ['code', 'details', 'message', 'status']);
  assert.equal(body.status, 'error');
  assert.equal(body.code, code);
  assert.equal(body.message, D[code].message);
  return body;
}
const json = (data, method = 'POST') => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

test('404 de ruta y recurso mock desconocido', async () => {
  await expectError('/api/no-existe', C.ROUTE_NOT_FOUND);
  await expectError('/api/mocks/no-existe', C.MOCK_RESOURCE_NOT_FOUND);
});
test('cantidades inválidas tanto en GET como POST', async () => {
  for (const qty of ['-1', '0', '1.5', 'abc', '101', '', '1e1', '1&qty=2', '2&qty[x]=1']) {
    await expectError('/api/mocks/users?qty=' + qty, C.INVALID_MOCK_QTY);
    await expectError('/api/mocks/seed?qty=' + qty, C.INVALID_MOCK_QTY, { method: 'POST' });
  }
});
test('IDs inválidos, estados, roles y tipos incorrectos', async () => {
  for (const resource of ['users', 'products', 'orders']) await expectError('/api/' + resource + '/bad-id', C.INVALID_ID);
  await expectError('/api/products?status=INVALID', C.INVALID_STATUS);
  await expectError('/api/products?page=-1', C.INVALID_PAGINATION);
  await expectError('/api/products', C.INVALID_FIELD, json({ name: 12, price: 20 }));
  await expectError('/api/products', C.INVALID_FIELD, json({ name: 'Caja', price: -1 }));
  await expectError('/api/products', C.INVALID_FIELD, json({ name: 'Caja', price: 20, stock: 1.5 }));
  await expectError('/api/users', C.INVALID_BODY, json([]));
  await expectError('/api/users', C.INVALID_ROLE, json({ firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', password: '12345678', role: 'INVALID' }));
  await expectError('/api/users/' + id, C.INVALID_FIELD, json({ email: null }, 'PUT'));
});
test('JSON malformado y cuerpo demasiado grande', async () => {
  await expectError('/api/users', C.INVALID_JSON, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"x":' });
  await expectError('/api/users', C.PAYLOAD_TOO_LARGE, json({ value: 'x'.repeat(1100000) }));
});
test('entidades inexistentes y email duplicado (repositorios simulados)', async t => {
  t.mock.method(UserRepository.prototype, 'getById', async () => null);
  t.mock.method(ProductRepository.prototype, 'getById', async () => null);
  t.mock.method(OrderRepository.prototype, 'getById', async () => null);
  t.mock.method(UserRepository.prototype, 'findByEmail', async () => ({ _id: id }));
  await expectError('/api/users/' + id, C.USER_NOT_FOUND);
  await expectError('/api/products/' + id, C.PRODUCT_NOT_FOUND);
  await expectError('/api/orders/' + id, C.ORDER_NOT_FOUND);
  await expectError('/api/users', C.EMAIL_CONFLICT, json({ firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', password: '12345678' }));
});
test('fallo en carga de mocks sin exponer el mensaje de MongoDB', async t => {
  t.mock.method(MockRepository.prototype, 'insertSeedData', async () => { throw new Error('secreto de MongoDB'); });
  const result = await expectError('/api/mocks/seed?qty=1', C.MOCK_SEED_FAILED, { method: 'POST' });
  assert.ok(!JSON.stringify(result).includes('secreto'));
});
test('fallo durante generación y error desconocido', async t => {
  t.mock.method(MockService.prototype, 'makeBundle', () => { throw new Error('secreto'); });
  await expectError('/api/mocks/users?qty=1', C.MOCK_GENERATION_FAILED);
  t.mock.method(MockRepository.prototype, 'getCounts', async () => { throw new Error('secreto'); });
  await expectError('/api/mocks/counts', C.INTERNAL_ERROR);
});
test('errores técnicos normalizados', () => {
  for (const [error, code] of [
    [{ name: 'ValidationError' }, C.VALIDATION_ERROR],
    [{ name: 'CastError' }, C.INVALID_ID],
    [{ code: 11000 }, C.DUPLICATE_RECORD],
    [{ name: 'MongoServerSelectionError' }, C.DATABASE_UNAVAILABLE],
    [new Error('privado'), C.INTERNAL_ERROR]
  ]) assert.equal(normalizeError(error).code, code);
});
test('mocks sin persistencia, relaciones y esquemas reales', async t => {
  t.mock.method(MockRepository.prototype, 'insertSeedData', async () => assert.fail('GET no debe insertar'));
  const response = await fetch(base + '/api/mocks/all?qty=5');
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.persistido, false);
  const { users, couriers, orders, deliveries } = result.data;
  assert.equal(users.length, 5);
  assert.equal(couriers.length, 2);
  for (const u of users) { assert.equal(u.role, USER_ROLES.USER); assert.ok(!('password' in u)); }
  for (const u of couriers) assert.equal(u.role, USER_ROLES.COURIER);
  for (const o of orders) {
    assert.ok(users.some(u => u._id === o.customer));
    assert.ok(couriers.some(u => u._id === o.courier));
    assert.ok(Object.values(ORDER_STATUS).includes(o.status));
    assert.ok(Object.values(ORDER_PRIORITY).includes(o.priority));
    await new Order(o).validate();
  }
  for (const d of deliveries) {
    assert.ok(orders.some(o => o._id === d.order && o.courier === d.courier));
    assert.ok(Object.values(DELIVERY_STATUS).includes(d.status));
    await new Delivery(d).validate();
  }
  const couriersResponse = await fetch(base + '/api/mocks/couriers?qty=3');
  assert.equal((await couriersResponse.json()).data.length, 3);
});
test('seed correcto preserva relaciones y guarda hash, no texto plano', async t => {
  t.mock.method(MockRepository.prototype, 'insertSeedData', async ({ users, orders, deliveries }) => {
    for (const user of users) {
      assert.match(user.password, /^\$2[aby]\$/);
      await new User(user).validate();
    }
    for (const order of orders) {
      assert.ok(users.some(u => u._id === order.customer && u.role === USER_ROLES.USER));
      assert.ok(users.some(u => u._id === order.courier && u.role === USER_ROLES.COURIER));
      await new Order(order).validate();
    }
    for (const delivery of deliveries) await new Delivery(delivery).validate();
    return { users: users.length, couriers: 1, orders: orders.length, deliveries: deliveries.length };
  });
  const response = await fetch(base + '/api/mocks/seed?qty=2', { method: 'POST' });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.insertados, 7);
});
