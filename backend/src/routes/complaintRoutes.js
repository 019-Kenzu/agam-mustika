import { Router } from 'express';
import {
  createComplaint,
  getComplaints,
  resolveComplaint,
} from '../controllers/complaintController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, authorizeRoles('admin', 'waiter'), getComplaints);
router.post('/', authenticate, authorizeRoles('waiter', 'admin'), createComplaint);
router.patch('/:id/resolve', authenticate, authorizeRoles('admin'), resolveComplaint);

export default router;
