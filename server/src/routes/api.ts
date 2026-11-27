import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, requireTenantContext } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { prisma } from '../prisma/prisma.js';
import { logAuditEvent } from '../middleware/audit.js';

import * as authCtrl from '../controllers/authController.js';
import * as workspaceCtrl from '../controllers/workspaceController.js';
import * as projectCtrl from '../controllers/projectController.js';
import * as boardCtrl from '../controllers/boardController.js';
import * as sprintCtrl from '../controllers/sprintController.js';
import * as issueCtrl from '../controllers/issueController.js';
import * as webhookCtrl from '../controllers/webhookController.js';
import * as billingCtrl from '../controllers/billingController.js';
import * as auditCtrl from '../controllers/auditController.js';
import * as analyticsCtrl from '../controllers/analyticsController.js';

const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

const router = Router();

// ================= AUTH ROUTES =================
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', authenticateToken, authCtrl.getCurrentUser);

// ================= WORKSPACE ROUTES =================
router.get('/workspaces', authenticateToken, workspaceCtrl.listWorkspaces);
router.post('/workspaces', authenticateToken, workspaceCtrl.createWorkspace);
router.get('/workspaces/:workspaceId', authenticateToken, requireTenantContext, workspaceCtrl.getWorkspaceDetails);
router.post(
  '/workspaces/:workspaceId/members',
  authenticateToken,
  requireTenantContext,
  requireRole('ADMIN'),
  workspaceCtrl.inviteMember
);
router.patch(
  '/workspaces/:workspaceId/members/:memberUserId',
  authenticateToken,
  requireTenantContext,
  requireRole('ADMIN'),
  workspaceCtrl.updateMemberRole
);
router.delete(
  '/workspaces/:workspaceId/members/:memberUserId',
  authenticateToken,
  requireTenantContext,
  requireRole('ADMIN'),
  workspaceCtrl.removeMember
);

// ================= PROJECT ROUTES =================
router.get('/projects', authenticateToken, requireTenantContext, projectCtrl.listProjects);
router.post('/projects', authenticateToken, requireTenantContext, requireRole('ADMIN'), projectCtrl.createProject);
router.get('/projects/:id', authenticateToken, requireTenantContext, projectCtrl.getProjectDetails);
router.delete('/projects/:id', authenticateToken, requireTenantContext, requireRole('ADMIN'), projectCtrl.deleteProject);

// ================= BOARD ROUTES =================
router.get('/boards', authenticateToken, requireTenantContext, boardCtrl.listBoards);
router.post('/boards', authenticateToken, requireTenantContext, requireRole('MEMBER'), boardCtrl.createBoard);
router.get('/boards/:id', authenticateToken, requireTenantContext, boardCtrl.getBoardDetails);
router.patch('/boards/:id/workflow', authenticateToken, requireTenantContext, requireRole('ADMIN'), boardCtrl.updateBoardWorkflow);

// ================= SPRINT ROUTES =================
router.get('/sprints', authenticateToken, requireTenantContext, sprintCtrl.listSprints);
router.post('/sprints', authenticateToken, requireTenantContext, requireRole('MEMBER'), sprintCtrl.createSprint);
router.post('/sprints/:id/start', authenticateToken, requireTenantContext, requireRole('MEMBER'), sprintCtrl.startSprint);
router.post('/sprints/:id/complete', authenticateToken, requireTenantContext, requireRole('MEMBER'), sprintCtrl.completeSprint);

// ================= ISSUE & COMMENT ROUTES =================
router.get('/issues', authenticateToken, requireTenantContext, issueCtrl.listIssues);
router.post('/issues', authenticateToken, requireTenantContext, requireRole('MEMBER'), issueCtrl.createIssue);
router.get('/issues/:id', authenticateToken, requireTenantContext, issueCtrl.getIssueDetails);
router.patch('/issues/:id', authenticateToken, requireTenantContext, requireRole('MEMBER'), issueCtrl.updateIssue);
router.delete('/issues/:id', authenticateToken, requireTenantContext, requireRole('MEMBER'), issueCtrl.deleteIssue);
router.post('/issues/:id/comments', authenticateToken, requireTenantContext, requireRole('VIEWER'), issueCtrl.addComment);

// Issue Attachment Upload
router.post(
  '/issues/:id/attachments',
  authenticateToken,
  requireTenantContext,
  requireRole('MEMBER'),
  upload.single('file'),
  async (req: any, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }

      const { id: issueId } = req.params;
      const fileUrl = `/uploads/${req.file.filename}`;

      const attachment = await prisma.attachment.create({
        data: {
          workspaceId: req.workspaceId!,
          issueId,
          userId: req.user!.id,
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          url: fileUrl,
        },
      });

      await logAuditEvent({
        workspaceId: req.workspaceId!,
        userId: req.user!.id,
        action: 'ATTACHMENT_UPLOADED',
        entityType: 'ISSUE',
        entityId: issueId,
        details: { filename: req.file.originalname, size: req.file.size },
      });

      res.status(201).json(attachment);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'File upload failed' });
    }
  }
);

// ================= WEBHOOK ROUTES =================
router.get('/webhooks', authenticateToken, requireTenantContext, requireRole('ADMIN'), webhookCtrl.listWebhooks);
router.post('/webhooks', authenticateToken, requireTenantContext, requireRole('ADMIN'), webhookCtrl.createWebhook);
router.post('/webhooks/:id/test', authenticateToken, requireTenantContext, requireRole('ADMIN'), webhookCtrl.testWebhook);
router.get('/webhooks/:id/deliveries', authenticateToken, requireTenantContext, requireRole('ADMIN'), webhookCtrl.getWebhookDeliveries);
router.delete('/webhooks/:id', authenticateToken, requireTenantContext, requireRole('ADMIN'), webhookCtrl.deleteWebhook);

// ================= BILLING & STRIPE ROUTES =================
router.get('/billing', authenticateToken, requireTenantContext, billingCtrl.getSubscriptionInfo);
router.post('/billing/checkout', authenticateToken, requireTenantContext, requireRole('OWNER'), billingCtrl.createCheckoutSession);
router.post('/billing/webhook', billingCtrl.handleStripeWebhook);

// ================= AUDIT LOGS & ANALYTICS =================
router.get('/audit-logs', authenticateToken, requireTenantContext, requireRole('ADMIN'), auditCtrl.listAuditLogs);
router.get('/analytics', authenticateToken, requireTenantContext, analyticsCtrl.getWorkspaceAnalytics);

export default router;
