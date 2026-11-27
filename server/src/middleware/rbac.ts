import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types/index.js';

const ROLE_HIERARCHY: Record<UserRole, number> = {
  VIEWER: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

/**
 * Middleware to enforce role-based access control (RBAC).
 * Requires the user's role to be at least minRole in the hierarchy.
 */
export const requireRole = (minRole: UserRole) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.userRole) {
      res.status(403).json({ error: 'Permission denied: No workspace role detected' });
      return;
    }

    const currentRank = ROLE_HIERARCHY[req.userRole] || 0;
    const requiredRank = ROLE_HIERARCHY[minRole] || 0;

    if (currentRank < requiredRank) {
      res.status(403).json({
        error: `Permission denied: Requires at least ${minRole} privileges (Current: ${req.userRole})`,
      });
      return;
    }

    next();
  };
};
