import { Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { logAuditEvent } from '../middleware/audit.js';
import { dispatchWorkspaceWebhook } from '../services/webhookDispatcher.js';

export const listWebhooks = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const webhooks = await prisma.webhook.findMany({
      where: { workspaceId: req.workspaceId! },
      include: {
        _count: { select: { deliveries: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(webhooks);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list webhooks' });
  }
};

export const createWebhook = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { url, events } = req.body;
    if (!url) {
      res.status(400).json({ error: 'Webhook URL is required' });
      return;
    }

    const secret = 'whsec_' + crypto.randomBytes(24).toString('hex');
    const webhook = await prisma.webhook.create({
      data: {
        workspaceId: req.workspaceId!,
        url,
        secret,
        events: events || 'issue.created,issue.updated,issue.deleted,sprint.started,sprint.completed',
        isActive: true,
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'WEBHOOK_CREATED',
      entityType: 'WEBHOOK',
      entityId: webhook.id,
      details: { url, events: webhook.events },
    });

    res.status(201).json(webhook);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create webhook' });
  }
};

export const testWebhook = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const webhook = await prisma.webhook.findFirst({
      where: { id, workspaceId: req.workspaceId! },
    });

    if (!webhook) {
      res.status(404).json({ error: 'Webhook not found' });
      return;
    }

    // Trigger test event
    await dispatchWorkspaceWebhook(req.workspaceId!, 'test.ping', {
      message: 'Test ping from Jira SaaS platform',
      triggeredBy: req.user!.email,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Test webhook event dispatched successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to dispatch test webhook' });
  }
};

export const getWebhookDeliveries = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deliveries = await prisma.webhookDelivery.findMany({
      where: { webhookId: id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json(deliveries);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load deliveries' });
  }
};

export const deleteWebhook = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.webhook.delete({ where: { id } });
    res.json({ message: 'Webhook deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete webhook' });
  }
};
