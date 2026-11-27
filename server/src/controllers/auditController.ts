import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';

export const listAuditLogs = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { entityType, entityId, limit = 50, page = 1 } = req.query;
    const where: any = { workspaceId: req.workspaceId! };

    if (entityType) where.entityType = String(entityType);
    if (entityId) where.entityId = String(entityId);

    const take = Math.min(parseInt(String(limit), 10) || 50, 100);
    const skip = (Math.max(parseInt(String(page), 10) || 1, 1) - 1) * take;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      prisma.auditLog.count({ where }),
    ]);

    // Attach user details for display
    const userIds = Array.from(new Set(logs.map((l) => l.userId).filter(Boolean))) as string[];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const enrichedLogs = logs.map((log) => ({
      ...log,
      user: log.userId ? userMap.get(log.userId) || null : null,
      detailsParsed: (() => {
        try {
          return JSON.parse(log.details);
        } catch {
          return log.details;
        }
      })(),
    }));

    res.json({
      logs: enrichedLogs,
      pagination: {
        total,
        page: parseInt(String(page), 10) || 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list audit logs' });
  }
};
