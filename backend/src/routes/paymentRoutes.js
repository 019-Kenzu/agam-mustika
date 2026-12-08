import { Router } from 'express';
import {
  approvePayment,
  getPayments,
  rejectPayment,
  uploadPaymentProof,
} from '../controllers/paymentController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.post('/:orderCode/proof', upload.single('payment_proof'), uploadPaymentProof);
router.get('/', authenticate, authorizeRoles('admin', 'cashier'), getPayments);
router.patch('/:orderId/approve', authenticate, authorizeRoles('admin', 'cashier'), approvePayment);
router.patch('/:orderId/reject', authenticate, authorizeRoles('admin', 'cashier'), rejectPayment);

export default router;
