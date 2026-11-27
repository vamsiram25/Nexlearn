import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest, PLAN_LIMITS } from '../types/index.js';
import { logAuditEvent } from '../middleware/audit.js';

export const listWorkspaces = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: req.user!.id },
      include: {
        workspace: {
          include: {
            _count: {
              select: {
                members: true,
                projects: true,
              },
            },
          },
        },
      },
    });

    res.json(
      memberships.map((m) => ({
        ...m.workspace,
        userRole: m.role,
        memberCount: m.workspace._count.members,
        projectCount: m.workspace._count.projects,
      }))
    );
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list workspaces' });
  }
};

export const getWorkspaceDetails = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: req.workspaceId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
        projects: true,
      },
    });

    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    res.json({
      ...workspace,
      userRole: req.userRole,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get workspace' });
  }
};

export const createWorkspace = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Workspace name is required' });
      return;
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-') + '-' + Math.random().toString(36).substring(2, 6);

    const workspace = await prisma.workspace.create({
      data: {
        name,
        slug,
        plan: 'FREE',
        members: {
          create: {
            userId: req.user!.id,
            role: 'OWNER',
          },
        },
      },
    });

    await logAuditEvent({
      workspaceId: workspace.id,
      userId: req.user!.id,
      action: 'WORKSPACE_CREATED',
      entityType: 'WORKSPACE',
      entityId: workspace.id,
      details: { name },
    });

    res.status(201).json(workspace);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create workspace' });
  }
};

export const inviteMember = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email, role = 'MEMBER' } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    // Check workspace member limit
    const workspace = await prisma.workspace.findUnique({
      where: { id: req.workspaceId },
      include: { _count: { select: { members: true } } },
    });

    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    if (workspace.maxMembers !== -1 && workspace._count.members >= workspace.maxMembers) {
      res.status(403).json({
        error: `Plan limit reached: ${workspace.plan} plan allows maximum ${workspace.maxMembers} members. Upgrade plan for more seats.`,
      });
      return;
    }

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Create user placeholder with random password
      const bcrypt = (await import('bcryptjs')).default;
      const dummyPassword = Math.random().toString(36).slice(-10);
      const passwordHash = await bcrypt.hash(dummyPassword, 10);
      user = await prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
          passwordHash,
        },
      });
    }

    // Check if already a member
    const existingMembership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: req.workspaceId!,
          userId: user.id,
        },
      },
    });

    if (existingMembership) {
      res.status(409).json({ error: 'User is already a member of this workspace' });
      return;
    }

    const membership = await prisma.workspaceMember.create({
      data: {
        workspaceId: req.workspaceId!,
        userId: user.id,
        role,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'MEMBER_INVITED',
      entityType: 'MEMBER',
      entityId: user.id,
      details: { email, role },
    });

    res.status(201).json(membership);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to invite member' });
  }
};

export const updateMemberRole = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { memberUserId } = req.params;
    const { role } = req.body;

    if (!['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'].includes(role)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }

    const updated = await prisma.workspaceMember.update({
      where: {
        workspaceId_userId: {
          workspaceId: req.workspaceId!,
          userId: memberUserId,
        },
      },
      data: { role },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'MEMBER_ROLE_UPDATED',
      entityType: 'MEMBER',
      entityId: memberUserId,
      details: { newRole: role },
    });

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update role' });
  }
};

export const removeMember = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { memberUserId } = req.params;

    // Prevent removing the last owner
    if (memberUserId === req.user!.id && req.userRole === 'OWNER') {
      const ownerCount = await prisma.workspaceMember.count({
        where: { workspaceId: req.workspaceId!, role: 'OWNER' },
      });
      if (ownerCount <= 1) {
        res.status(400).json({ error: 'Cannot remove the only owner of this workspace' });
        return;
      }
    }

    await prisma.workspaceMember.delete({
      where: {
        workspaceId_userId: {
          workspaceId: req.workspaceId!,
          userId: memberUserId,
        },
      },
    });

    await logAuditEvent({
      workspaceId: req.workspaceId!,
      userId: req.user!.id,
      action: 'MEMBER_REMOVED',
      entityType: 'MEMBER',
      entityId: memberUserId,
      details: { removedUserId: memberUserId },
    });

    res.json({ message: 'Member removed successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to remove member' });
  }
};
