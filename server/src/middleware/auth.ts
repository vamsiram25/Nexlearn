import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest, AuthenticatedUser, UserRole } from '../types/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-jira-saas-2026';

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Authentication token is required' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
    return;
  }
};

/**
 * Ensures workspace isolation by extracting workspaceId from:
 * 1. Request header 'x-workspace-id'
 * 2. Route param ':workspaceId'
 * 3. Query param '?workspaceId='
 *
 * Verifies that the authenticated user is an active member of this workspace
 * and attaches workspaceId and member role to req.
 */
export const requireTenantContext = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const workspaceId =
    (req.headers['x-workspace-id'] as string) ||
    req.params.workspaceId ||
    (req.query.workspaceId as string);

  if (!workspaceId) {
    res.status(400).json({ error: 'Missing tenant context: x-workspace-id header or param required' });
    return;
  }

  try {
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: req.user.id,
        },
      },
      include: {
        workspace: true,
      },
    });

    if (!membership) {
      res.status(403).json({ error: 'Tenant access denied: You are not a member of this workspace' });
      return;
    }

    req.workspaceId = workspaceId;
    req.userRole = membership.role as UserRole;
    next();
  } catch (error) {
    console.error('Tenant context error:', error);
    res.status(500).json({ error: 'Internal server error verifying tenant isolation' });
  }
};
