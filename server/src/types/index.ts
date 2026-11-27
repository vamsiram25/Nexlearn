import { Request } from 'express';

export type UserRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
export type PlanType = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  workspaceId?: string;
  userRole?: UserRole;
}

export interface BoardColumnConfig {
  id: string;
  name: string;
}

export const PLAN_LIMITS = {
  FREE: {
    maxProjects: 3,
    maxMembers: 5,
    features: ['basic_boards', 'issue_tracking', 'comments'],
  },
  PRO: {
    maxProjects: 20,
    maxMembers: 50,
    features: ['basic_boards', 'issue_tracking', 'comments', 'sprints', 'custom_workflows', 'webhooks', 'analytics'],
  },
  ENTERPRISE: {
    maxProjects: -1, // Unlimited
    maxMembers: -1,  // Unlimited
    features: ['basic_boards', 'issue_tracking', 'comments', 'sprints', 'custom_workflows', 'webhooks', 'analytics', 'audit_logs', 'priority_support'],
  },
} as const;
