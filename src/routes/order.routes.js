import { Router } from 'express';
import { orderController } from '../controllers/order.controller.js';

const router = Router();
router.get('/:id', orderController.getById);
export default router;
