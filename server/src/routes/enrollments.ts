import { Router } from 'express';
import { EnrollmentController } from '../controllers/enrollmentController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/:courseId/enroll', authenticate, EnrollmentController.enroll);
router.get('/my-enrollments', authenticate, EnrollmentController.getMyEnrollments);
router.post('/progress/:lessonId', authenticate, EnrollmentController.updateProgress);
router.get('/progress/:courseId', authenticate, EnrollmentController.getCourseProgress);

export default router;
