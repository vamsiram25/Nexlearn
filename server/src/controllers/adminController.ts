import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class AdminController {
  static async getDashboard(req: AuthRequest, res: Response): Promise<void> {
    try {
      const [
        totalUsers,
        totalCourses,
        totalEnrollments,
        totalRevenue,
        recentUsers,
        recentEnrollments,
        usersByRole,
        coursesByStatus,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.course.count(),
        prisma.enrollment.count(),
        prisma.payment.aggregate({
          where: { status: 'COMPLETED' },
          _sum: { amount: true },
        }),
        prisma.user.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
          },
        }),
        prisma.enrollment.findMany({
          take: 10,
          orderBy: { enrolledAt: 'desc' },
          include: {
            user: { select: { name: true, email: true } },
            course: { select: { title: true } },
          },
        }),
        prisma.user.groupBy({
          by: ['role'],
          _count: true,
        }),
        prisma.course.groupBy({
          by: ['status'],
          _count: true,
        }),
      ]);

      // Monthly signups (last 6 months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const recentSignups = await prisma.user.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true },
      });

      const signupsByMonth: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        signupsByMonth[key] = 0;
      }

      recentSignups.forEach((u) => {
        const key = `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, '0')}`;
        if (signupsByMonth[key] !== undefined) {
          signupsByMonth[key]++;
        }
      });

      sendSuccess(res, {
        stats: {
          totalUsers,
          totalCourses,
          totalEnrollments,
          totalRevenue: Number(totalRevenue._sum.amount || 0),
        },
        recentUsers,
        recentEnrollments,
        usersByRole: usersByRole.map((r) => ({
          role: r.role,
          count: r._count,
        })),
        coursesByStatus: coursesByStatus.map((c) => ({
          status: c.status,
          count: c._count,
        })),
        signupsByMonth: Object.entries(signupsByMonth).map(([month, count]) => ({
          month,
          count,
        })),
      });
    } catch (error) {
      console.error('GetDashboard error:', error);
      sendError(res, 'Failed to fetch dashboard data.');
    }
  }

  static async getAllUsers(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { page = '1', limit = '20', search, role } = req.query as any;
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);

      const where: any = {};
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ];
      }
      if (role) where.role = role;

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
            _count: {
              select: { courses: true, enrollments: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.count({ where }),
      ]);

      sendSuccess(res, users, undefined, 200, {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      });
    } catch (error) {
      console.error('GetAllUsers error:', error);
      sendError(res, 'Failed to fetch users.');
    }
  }

  static async updateUserRole(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      const user = await prisma.user.update({
        where: { id: userId },
        data: { role },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });

      sendSuccess(res, user, 'User role updated successfully.');
    } catch (error) {
      console.error('UpdateUserRole error:', error);
      sendError(res, 'Failed to update user role.');
    }
  }
}
