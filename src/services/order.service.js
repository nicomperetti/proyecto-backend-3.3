import { OrderRepository } from '../repositories/order.repository.js';
import { OrderNotFoundError } from '../errors/domain-errors.js';
import { assertObjectId } from '../utils/validators.js';

export class OrderService {
  constructor(repository = new OrderRepository()) {
    this.repository = repository;
  }
  async getById(id) {
    assertObjectId(id);
    const order = await this.repository.getById(id);
    if (!order) throw new OrderNotFoundError();
    return order;
  }
}
