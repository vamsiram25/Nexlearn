import { Router } from 'express';
import { CertificateController } from '../controllers/certificateController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/:courseId/generate', authenticate, CertificateController.generate);
router.get('/download/:id', authenticate, CertificateController.download);
router.get('/my-certificates', authenticate, CertificateController.getMyCertificates);

export default router;
