import { Router } from 'express';
import { body } from 'express-validator';
import { CourseController } from '../controllers/courseController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { uploadVideo, uploadImage } from '../middleware/upload';

const router = Router();

// Public routes
router.get('/', CourseController.getAll);
router.get('/:id', CourseController.getById);

// Instructor routes
router.post(
  '/',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  validate([
    body('title').notEmpty().withMessage('Title is required'),
    body('description').notEmpty().withMessage('Description is required'),
  ]),
  CourseController.create
);

router.put(
  '/:id',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  CourseController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  CourseController.delete
);

router.get(
  '/instructor/my-courses',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  CourseController.getInstructorCourses
);

// Module routes
router.post(
  '/:id/modules',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  validate([
    body('title').notEmpty().withMessage('Module title is required'),
  ]),
  CourseController.addModule
);

// Lesson routes
router.post(
  '/modules/:moduleId/lessons',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  validate([
    body('title').notEmpty().withMessage('Lesson title is required'),
  ]),
  CourseController.addLesson
);

// Video upload
router.post(
  '/lessons/:lessonId/upload',
  authenticate,
  authorize('INSTRUCTOR', 'ADMIN'),
  uploadVideo.single('video'),
  CourseController.uploadVideo
);

export default router;
