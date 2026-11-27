import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { logAuditEvent } from '../middleware/audit.js';

export const listProjects = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const projects = await prisma.project.findMany({
      where: { workspaceId: req.workspaceId! },
      include: {
        boards: true,
        sprints: true,
        _count: {
          select: { issues: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(projects);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list projects' });
  }
};

export const createProject = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, key, description } = req.body;

    if (!name || !key) {
      res.status(400).json({ error: 'Project name and key are required' });
      return;
    }

    const cleanKey = key.toUpperCase().trim();

    // Check plan limits
    const workspace = await prisma.workspace.findUnique({
      where: { id: req.workspaceId! },
      include: { _count: { select: { projects: true } } },
    });

    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    if (workspace.maxProjects !== -1 && workspace._count.projects >= workspace.maxProjects) {
      res.status(403).json({
        error: `Plan limit reached: ${workspace.plan} plan allows maximum ${workspace.maxProjects} projects. Upgrade plan for more projects.`,
      });
      return;
    }

    // Check unique key
    const existing = await prisma.project.findUnique({
      where: {
        workspaceId_key: {
          workspaceId: req.workspaceId!,
          key: cleanKey,
        },
      },
    });

    if (existing) {
      res.status(409).json({ error: `Project with key ${cleanKey} already exists in this workspace` });
      return;
    }

    const project = await prisma.project.create({
      data: {
        workspaceId: req.workspaceId!,
        name,
        key: cleanKey,
        description,
        leadId: req.user!.id,
      },
    });

    // Create default Kanban Board
    await prisma.board.create({
      data: {
        workspaceId: req.workspaceId!,
        projectId: project.id,
        name: `${name} Board`,
        type: 'KANBAN',
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'PROJECT_CREATED',
      entityType: 'PROJECT',
      entityId: project.id,
      details: { name, key: cleanKey },
    });

    res.status(201).json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create project' });
  }
};

export const getProjectDetails = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const project = await prisma.project.findFirst({
      where: { id, workspaceId: req.workspaceId! },
      include: {
        boards: true,
        sprints: true,
        issues: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
            reporter: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    res.json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get project' });
  }
};

export const deleteProject = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.project.delete({
      where: { id },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'PROJECT_DELETED',
      entityType: 'PROJECT',
      entityId: id,
      details: { projectId: id },
    });

    res.json({ message: 'Project deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete project' });
  }
};
