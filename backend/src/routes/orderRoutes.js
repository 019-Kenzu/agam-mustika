import { Router } from 'express';
import {
  createOrder,
  getOrderByCode,
  getOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.post('/', createOrder);
router.get('/code/:orderCode', getOrderByCode);
router.get('/', authenticate, authorizeRoles('admin', 'cashier', 'kitchen', 'waiter'), getOrders);
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('admin', 'kitchen', 'waiter'),
  updateOrderStatus
);

export default router;
