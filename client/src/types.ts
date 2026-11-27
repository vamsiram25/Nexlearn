export type UserRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
export type PlanType = 'FREE' | 'PRO' | 'ENTERPRISE';
export type IssueType = 'STORY' | 'TASK' | 'BUG' | 'EPIC';
export type IssueStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type IssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: PlanType;
  subscriptionStatus: string;
  maxProjects: number;
  maxMembers: number;
  userRole?: UserRole;
  memberCount?: number;
  projectCount?: number;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  description?: string;
  leadId?: string;
}

export interface BoardColumn {
  id: string;
  name: string;
}

export interface Board {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  type: string;
  columns: string; // JSON
}

export interface Sprint {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  goal?: string;
  status: SprintStatus;
  startDate?: string;
  endDate?: string;
  _count?: {
    issues: number;
  };
}

export interface Issue {
  id: string;
  workspaceId: string;
  projectId: string;
  sprintId?: string | null;
  boardId?: string | null;
  key: string;
  title: string;
  description?: string | null;
  type: IssueType;
  status: IssueStatus | string;
  priority: IssuePriority;
  storyPoints?: number | null;
  order: number;
  reporterId: string;
  assigneeId?: string | null;
  dueDate?: string | null;
  customFields?: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: User | null;
  reporter?: User | null;
  sprint?: { id: string; name: string; status: SprintStatus } | null;
  project?: { id: string; name: string; key: string };
  _count?: {
    comments: number;
    attachments: number;
  };
}

export interface Comment {
  id: string;
  workspaceId: string;
  issueId: string;
  userId: string;
  content: string;
  createdAt: string;
  user: User;
}

export interface Attachment {
  id: string;
  workspaceId: string;
  issueId: string;
  userId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
  user: { id: string; name: string };
}

export interface Webhook {
  id: string;
  workspaceId: string;
  url: string;
  secret: string;
  events: string;
  isActive: boolean;
  createdAt: string;
  _count?: {
    deliveries: number;
  };
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  payload: string;
  statusCode?: number;
  status: string;
  error?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  workspaceId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
  user?: User | null;
  detailsParsed?: any;
}
