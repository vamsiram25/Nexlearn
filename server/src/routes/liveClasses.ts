import { Router } from 'express';
import { body } from 'express-validator';
import { LiveClassController } from '../controllers/liveClassController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.get('/', authenticate, LiveClassController.getAll);
router.get('/:id', authenticate, LiveClassController.getById);

router.post(
  '/',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  validate([
    body('title').notEmpty().withMessage('Title is required'),
    body('scheduledAt').isISO8601().withMessage('Valid date is required'),
    body('courseId').notEmpty().withMessage('Course ID is required'),
  ]),
  LiveClassController.create
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  validate([
    body('status').isIn(['SCHEDULED', 'LIVE', 'ENDED']).withMessage('Invalid status'),
  ]),
  LiveClassController.updateStatus
);

router.post('/:id/join', authenticate, LiveClassController.join);

export default router;
