import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { logAuditEvent } from '../middleware/audit.js';

export const listBoards = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.query;
    const where: any = { workspaceId: req.workspaceId! };
    if (projectId) where.projectId = String(projectId);

    const boards = await prisma.board.findMany({
      where,
      include: { project: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json(boards);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list boards' });
  }
};

export const getBoardDetails = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const board = await prisma.board.findFirst({
      where: { id, workspaceId: req.workspaceId! },
      include: {
        project: true,
      },
    });

    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }

    // Get issues associated with project/board
    const issues = await prisma.issue.findMany({
      where: {
        workspaceId: req.workspaceId!,
        projectId: board.projectId,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
        reporter: { select: { id: true, name: true, email: true, avatarUrl: true } },
        _count: { select: { comments: true, attachments: true } },
      },
      orderBy: { order: 'asc' },
    });

    res.json({
      board,
      issues,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load board details' });
  }
};

export const createBoard = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { projectId, name, type = 'KANBAN', columns } = req.body;
    if (!projectId || !name) {
      res.status(400).json({ error: 'Project ID and board name are required' });
      return;
    }

    const defaultColumns = JSON.stringify([
      { id: 'backlog', name: 'Backlog' },
      { id: 'todo', name: 'To Do' },
      { id: 'in_progress', name: 'In Progress' },
      { id: 'in_review', name: 'In Review' },
      { id: 'done', name: 'Done' },
    ]);

    const board = await prisma.board.create({
      data: {
        workspaceId: req.workspaceId!,
        projectId,
        name,
        type,
        columns: columns ? JSON.stringify(columns) : defaultColumns,
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'BOARD_CREATED',
      entityType: 'PROJECT',
      entityId: board.id,
      details: { name, type },
    });

    res.status(201).json(board);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create board' });
  }
};

export const updateBoardWorkflow = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { columns, name } = req.body;

    const data: any = {};
    if (name) data.name = name;
    if (columns) data.columns = typeof columns === 'string' ? columns : JSON.stringify(columns);

    const updated = await prisma.board.update({
      where: { id },
      data,
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'WORKFLOW_UPDATED',
      entityType: 'PROJECT',
      entityId: id,
      details: { updatedColumns: columns },
    });

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update board workflow' });
  }
};
