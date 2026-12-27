import { Order } from '../models/order.model.js';

export class OrderRepository {
  async getById(id) {
    return Order.findById(id).select('customer courier items total status priority deliveryAddress createdAt updatedAt').lean();
  }
}
