import { Router } from 'express';
import { body } from 'express-validator';
import { PaymentController } from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.post(
  '/checkout',
  authenticate,
  validate([
    body('courseId').notEmpty().withMessage('Course ID is required'),
  ]),
  PaymentController.createCheckout
);

router.get('/history', authenticate, PaymentController.getPaymentHistory);
router.get('/revenue', authenticate, PaymentController.getInstructorRevenue);

export default router;
