import { Router } from 'express';
import { createUser, deleteUser, getUsers, updateUser } from '../controllers/userController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, authorizeRoles('admin'));

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;
