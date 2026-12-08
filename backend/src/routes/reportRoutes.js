import { Router } from 'express';
import { getSummary } from '../controllers/reportController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();
router.get('/summary', authenticate, authorizeRoles('admin'), getSummary);

export default router;
