import { Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';

export const getWorkspaceAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.query;
    const where: any = { workspaceId: req.workspaceId! };
    if (projectId) where.projectId = String(projectId);

    const [
      totalIssues,
      statusCounts,
      priorityCounts,
      typeCounts,
      activeSprint,
      recentActivity,
    ] = await Promise.all([
      prisma.issue.count({ where }),
      prisma.issue.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      prisma.issue.groupBy({
        by: ['priority'],
        where,
        _count: { id: true },
      }),
      prisma.issue.groupBy({
        by: ['type'],
        where,
        _count: { id: true },
      }),
      prisma.sprint.findFirst({
        where: {
          workspaceId: req.workspaceId!,
          status: 'ACTIVE',
          ...(projectId ? { projectId: String(projectId) } : {}),
        },
        include: {
          issues: true,
        },
      }),
      prisma.auditLog.findMany({
        where: { workspaceId: req.workspaceId! },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    // Calculate sprint burndown/velocity if active sprint
    let sprintMetrics = null;
    if (activeSprint) {
      const totalPoints = activeSprint.issues.reduce((sum, i) => sum + (i.storyPoints || 0), 0);
      const completedPoints = activeSprint.issues
        .filter((i) => i.status === 'DONE')
        .reduce((sum, i) => sum + (i.storyPoints || 0), 0);

      sprintMetrics = {
        sprintId: activeSprint.id,
        sprintName: activeSprint.name,
        startDate: activeSprint.startDate,
        endDate: activeSprint.endDate,
        totalIssues: activeSprint.issues.length,
        completedIssues: activeSprint.issues.filter((i) => i.status === 'DONE').length,
        totalPoints,
        completedPoints,
        remainingPoints: totalPoints - completedPoints,
        completionRate: totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0,
      };
    }

    res.json({
      summary: {
        totalIssues,
        byStatus: statusCounts.reduce((acc, curr) => ({ ...acc, [curr.status]: curr._count.id }), {}),
        byPriority: priorityCounts.reduce((acc, curr) => ({ ...acc, [curr.priority]: curr._count.id }), {}),
        byType: typeCounts.reduce((acc, curr) => ({ ...acc, [curr.type]: curr._count.id }), {}),
      },
      activeSprint: sprintMetrics,
      recentActivity,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch analytics' });
  }
};
