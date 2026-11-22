import { Router } from 'express';
import { body } from 'express-validator';
import { AdminController } from '../controllers/adminController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', AdminController.getDashboard);
router.get('/users', AdminController.getAllUsers);
router.patch(
  '/users/:userId/role',
  validate([
    body('role').isIn(['STUDENT', 'INSTRUCTOR', 'ADMIN']).withMessage('Invalid role'),
  ]),
  AdminController.updateUserRole
);

export default router;
