import { Router } from 'express';
import { createMenu, deleteMenu, getMenus, updateMenu } from '../controllers/menuController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', getMenus);
router.post('/', authenticate, authorizeRoles('admin'), upload.single('image'), createMenu);
router.put('/:id', authenticate, authorizeRoles('admin'), upload.single('image'), updateMenu);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteMenu);

export default router;
