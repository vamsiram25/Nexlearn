import { Router } from 'express';
import { body } from 'express-validator';
import { QuizController } from '../controllers/quizController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  validate([
    body('title').notEmpty().withMessage('Quiz title is required'),
    body('courseId').notEmpty().withMessage('Course ID is required'),
    body('questions').isArray({ min: 1 }).withMessage('At least one question is required'),
  ]),
  QuizController.create
);

router.get('/course/:courseId', QuizController.getCourseQuizzes);
router.get('/:id', authenticate, QuizController.getById);

router.post(
  '/:id/attempt',
  authenticate,
  validate([
    body('answers').isArray({ min: 1 }).withMessage('Answers are required'),
  ]),
  QuizController.submitAttempt
);

router.get('/:id/attempts', authenticate, QuizController.getAttempts);

export default router;
