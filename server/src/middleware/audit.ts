import { prisma } from '../prisma/prisma.js';

export interface AuditLogParams {
  workspaceId: string;
  userId?: string;
  action: string;
  entityType: 'ISSUE' | 'SPRINT' | 'PROJECT' | 'WORKSPACE' | 'BILLING' | 'WEBHOOK' | 'MEMBER';
  entityId: string;
  details: Record<string, any> | string;
}

export const logAuditEvent = async ({
  workspaceId,
  userId,
  action,
  entityType,
  entityId,
  details,
}: AuditLogParams): Promise<void> => {
  try {
    const detailsString = typeof details === 'string' ? details : JSON.stringify(details);
    await prisma.auditLog.create({
      data: {
        workspaceId,
        userId: userId || null,
        action,
        entityType,
        entityId,
        details: detailsString,
      },
    });
  } catch (error) {
    console.error('Failed to record audit log:', error);
  }
};
