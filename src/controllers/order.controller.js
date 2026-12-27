import { OrderService } from '../services/order.service.js';
import { asyncHandler } from '../utils/async-handler.js';

const service = new OrderService();
export const orderController = {
  getById: asyncHandler(async (req, res) => res.status(200).json({ status: 'success', data: await service.getById(req.params.id) }))
};
