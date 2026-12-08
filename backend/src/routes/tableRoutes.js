import { Router } from 'express';
import {
  createTable,
  deleteTable,
  getTables,
  updateTable,
  validateTableByCode,
} from '../controllers/tableController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.get('/validate/:code', validateTableByCode);
router.get('/', authenticate, authorizeRoles('admin', 'cashier', 'waiter'), getTables);
router.post('/', authenticate, authorizeRoles('admin'), createTable);
router.put('/:id', authenticate, authorizeRoles('admin'), updateTable);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteTable);

export default router;
