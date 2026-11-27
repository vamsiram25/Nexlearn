import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { logAuditEvent } from '../middleware/audit.js';
import { enqueueJob } from '../services/worker.js';

export const listSprints = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.query;
    const where: any = { workspaceId: req.workspaceId! };
    if (projectId) where.projectId = String(projectId);

    const sprints = await prisma.sprint.findMany({
      where,
      include: {
        _count: { select: { issues: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(sprints);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list sprints' });
  }
};

export const createSprint = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { projectId, name, goal, startDate, endDate } = req.body;
    if (!projectId || !name) {
      res.status(400).json({ error: 'Project ID and sprint name are required' });
      return;
    }

    const sprint = await prisma.sprint.create({
      data: {
        workspaceId: req.workspaceId!,
        projectId,
        name,
        goal,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        status: 'PLANNED',
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'SPRINT_CREATED',
      entityType: 'SPRINT',
      entityId: sprint.id,
      details: { name, projectId },
    });

    res.status(201).json(sprint);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create sprint' });
  }
};

export const startSprint = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.body;

    const sprint = await prisma.sprint.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // Default 2 weeks
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'SPRINT_STARTED',
      entityType: 'SPRINT',
      entityId: id,
      details: { sprintName: sprint.name },
    });

    // Enqueue background webhook and notification
    await enqueueJob({
      workspaceId: req.workspaceId!,
      type: 'DISPATCH_WEBHOOK',
      payload: { eventType: 'sprint.started', eventData: sprint },
    });

    res.json(sprint);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to start sprint' });
  }
};

export const completeSprint = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const sprint = await prisma.sprint.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        endDate: new Date(),
      },
      include: {
        issues: true,
      },
    });

    // Move uncompleted issues back to backlog
    const incompleteIssues = sprint.issues.filter((i) => i.status !== 'DONE');
    if (incompleteIssues.length > 0) {
      await prisma.issue.updateMany({
        where: {
          id: { in: incompleteIssues.map((i) => i.id) },
        },
        data: {
          sprintId: null,
          status: 'BACKLOG',
        },
      });
    }

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'SPRINT_COMPLETED',
      entityType: 'SPRINT',
      entityId: id,
      details: {
        sprintName: sprint.name,
        completedIssues: sprint.issues.filter((i) => i.status === 'DONE').length,
        rolledBackIssues: incompleteIssues.length,
      },
    });

    // Enqueue report generation job
    await enqueueJob({
      workspaceId: req.workspaceId!,
      type: 'GENERATE_REPORT',
      payload: { sprintId: id, sprintName: sprint.name },
    });

    res.json({
      message: 'Sprint completed',
      sprint,
      rolledBackCount: incompleteIssues.length,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to complete sprint' });
  }
};
