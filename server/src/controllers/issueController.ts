import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { logAuditEvent } from '../middleware/audit.js';
import { enqueueJob } from '../services/worker.js';

export const listIssues = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { projectId, sprintId, status, priority, type, search } = req.query;
    const where: any = { workspaceId: req.workspaceId! };

    if (projectId) where.projectId = String(projectId);
    if (sprintId) where.sprintId = sprintId === 'null' ? null : String(sprintId);
    if (status) where.status = String(status);
    if (priority) where.priority = String(priority);
    if (type) where.type = String(type);
    if (search) {
      where.OR = [
        { title: { contains: String(search) } },
        { description: { contains: String(search) } },
        { key: { contains: String(search) } },
      ];
    }

    const issues = await prisma.issue.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
        reporter: { select: { id: true, name: true, email: true, avatarUrl: true } },
        sprint: { select: { id: true, name: true, status: true } },
        project: { select: { id: true, name: true, key: true } },
        _count: { select: { comments: true, attachments: true } },
      },
      orderBy: [{ status: 'asc' }, { order: 'asc' }, { createdAt: 'desc' }],
    });

    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list issues' });
  }
};

export const getIssueDetails = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const issue = await prisma.issue.findFirst({
      where: { id, workspaceId: req.workspaceId! },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
        reporter: { select: { id: true, name: true, email: true, avatarUrl: true } },
        sprint: true,
        project: true,
        comments: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        attachments: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json(issue);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get issue' });
  }
};

export const createIssue = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      projectId,
      title,
      description,
      type = 'TASK',
      status = 'TODO',
      priority = 'MEDIUM',
      storyPoints,
      assigneeId,
      sprintId,
      dueDate,
      customFields,
    } = req.body;

    if (!projectId || !title) {
      res.status(400).json({ error: 'Project ID and title are required' });
      return;
    }

    const project = await prisma.project.findFirst({
      where: { id: projectId, workspaceId: req.workspaceId! },
    });

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    // Generate Issue Key (e.g. PRJ-1)
    const issueCount = await prisma.issue.count({
      where: { projectId },
    });
    const key = `${project.key}-${issueCount + 1}`;

    // Get max order in this status
    const maxOrderIssue = await prisma.issue.findFirst({
      where: { projectId, status },
      orderBy: { order: 'desc' },
    });
    const order = maxOrderIssue ? maxOrderIssue.order + 1.0 : 0.0;

    const issue = await prisma.issue.create({
      data: {
        workspaceId: req.workspaceId!,
        projectId,
        boardId: null,
        sprintId: sprintId || null,
        key,
        title,
        description,
        type,
        status,
        priority,
        storyPoints: storyPoints ? parseInt(storyPoints, 10) : null,
        order,
        reporterId: req.user!.id,
        assigneeId: assigneeId || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        customFields: customFields ? JSON.stringify(customFields) : null,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        reporter: { select: { id: true, name: true, email: true } },
        project: true,
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'ISSUE_CREATED',
      entityType: 'ISSUE',
      entityId: issue.id,
      details: { key: issue.key, title: issue.title, status: issue.status },
    });

    // Enqueue webhook dispatch
    await enqueueJob({
      workspaceId: req.workspaceId!,
      type: 'DISPATCH_WEBHOOK',
      payload: { eventType: 'issue.created', eventData: issue },
    });

    res.status(201).json(issue);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create issue' });
  }
};

export const updateIssue = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      status,
      priority,
      type,
      storyPoints,
      assigneeId,
      sprintId,
      dueDate,
      customFields,
      order,
    } = req.body;

    const existing = await prisma.issue.findFirst({
      where: { id, workspaceId: req.workspaceId! },
    });

    if (!existing) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    const data: any = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (status !== undefined) data.status = status;
    if (priority !== undefined) data.priority = priority;
    if (type !== undefined) data.type = type;
    if (storyPoints !== undefined) data.storyPoints = storyPoints ? parseInt(storyPoints, 10) : null;
    if (assigneeId !== undefined) data.assigneeId = assigneeId || null;
    if (sprintId !== undefined) data.sprintId = sprintId || null;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
    if (customFields !== undefined) data.customFields = JSON.stringify(customFields);
    if (order !== undefined) data.order = parseFloat(order);

    const updated = await prisma.issue.update({
      where: { id },
      data,
      include: {
        assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
        reporter: { select: { id: true, name: true, email: true, avatarUrl: true } },
        sprint: { select: { id: true, name: true, status: true } },
        project: { select: { id: true, name: true, key: true } },
      },
    });

    // Check status change for audit log
    if (status && status !== existing.status) {
      await logAuditEvent({
        workspaceId: req.workspaceId!,
        userId: req.user!.id,
        action: 'STATUS_UPDATED',
        entityType: 'ISSUE',
        entityId: id,
        details: { oldStatus: existing.status, newStatus: status, issueKey: updated.key },
      });

      // Background notification
      if (updated.assignee) {
        await enqueueJob({
          workspaceId: req.workspaceId!,
          type: 'SEND_NOTIFICATION',
          payload: {
            to: updated.assignee.email,
            subject: `Issue ${updated.key} status changed to ${status}`,
          },
        });
      }
    }

    await enqueueJob({
      workspaceId: req.workspaceId!,
      type: 'DISPATCH_WEBHOOK',
      payload: { eventType: 'issue.updated', eventData: updated },
    });

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update issue' });
  }
};

export const deleteIssue = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const issue = await prisma.issue.findFirst({
      where: { id, workspaceId: req.workspaceId! },
    });

    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    await prisma.issue.delete({ where: { id } });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'ISSUE_DELETED',
      entityType: 'ISSUE',
      entityId: id,
      details: { key: issue.key, title: issue.title },
    });

    res.json({ message: 'Issue deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete issue' });
  }
};

export const addComment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id: issueId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Comment content cannot be empty' });
      return;
    }

    const comment = await prisma.comment.create({
      data: {
        workspaceId: req.workspaceId!,
        issueId,
        userId: req.user!.id,
        content,
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'COMMENT_ADDED',
      entityType: 'ISSUE',
      entityId: issueId,
      details: { commentId: comment.id },
    });

    res.status(201).json(comment);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to add comment' });
  }
};
