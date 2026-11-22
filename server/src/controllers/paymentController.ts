import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';
import { Prisma } from '@prisma/client';

export class PaymentController {
  static async createCheckout(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { courseId } = req.body;
      const userId = req.user!.userId;

      const course = await prisma.course.findUnique({
        where: { id: courseId },
        include: { instructor: { select: { id: true, name: true } } },
      });

      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      // Check if already enrolled
      const existing = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });

      if (existing) {
        sendError(res, 'Already enrolled in this course.', 409);
        return;
      }

      const amount = Number(course.price);

      // In production: Create Stripe checkout session
      // const session = await stripe.checkout.sessions.create({ ... });

      // For demo: simulate payment
      const instructorShare = new Prisma.Decimal(amount * 0.7);
      const platformShare = new Prisma.Decimal(amount * 0.3);

      const payment = await prisma.payment.create({
        data: {
          amount: course.price,
          currency: 'usd',
          stripePaymentId: `sim_${Date.now()}`,
          stripeSessionId: `sess_${Date.now()}`,
          status: 'COMPLETED',
          instructorShare,
          platformShare,
          userId,
          courseId,
        },
      });

      // Auto-enroll after payment
      await prisma.enrollment.create({
        data: { userId, courseId },
      });

      sendSuccess(res, {
        payment,
        // checkoutUrl: session.url, // In production
        message: 'Payment successful. You are now enrolled.',
      }, 'Checkout completed.', 201);
    } catch (error) {
      console.error('CreateCheckout error:', error);
      sendError(res, 'Failed to create checkout.');
    }
  }

  static async getInstructorRevenue(req: AuthRequest, res: Response): Promise<void> {
    try {
      const instructorId = req.user!.userId;

      // Get all courses by this instructor
      const courses = await prisma.course.findMany({
        where: { instructorId },
        select: { id: true, title: true },
      });

      const courseIds = courses.map((c) => c.id);

      // Total revenue
      const totalRevenueResult = await prisma.payment.aggregate({
        where: {
          courseId: { in: courseIds },
          status: 'COMPLETED',
        },
        _sum: { instructorShare: true },
      });

      const totalRevenue = Number(totalRevenueResult._sum.instructorShare || 0);

      // Monthly revenue (last 12 months)
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const monthlyPayments = await prisma.payment.findMany({
        where: {
          courseId: { in: courseIds },
          status: 'COMPLETED',
          createdAt: { gte: twelveMonthsAgo },
        },
        select: {
          instructorShare: true,
          createdAt: true,
        },
      });

      const revenueByMonth: Record<string, number> = {};
      for (let i = 11; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        revenueByMonth[key] = 0;
      }

      monthlyPayments.forEach((p) => {
        const key = `${p.createdAt.getFullYear()}-${String(p.createdAt.getMonth() + 1).padStart(2, '0')}`;
        if (revenueByMonth[key] !== undefined) {
          revenueByMonth[key] += Number(p.instructorShare || 0);
        }
      });

      // Revenue by course
      const revenueByCourse = await Promise.all(
        courses.map(async (course) => {
          const result = await prisma.payment.aggregate({
            where: { courseId: course.id, status: 'COMPLETED' },
            _sum: { instructorShare: true },
            _count: true,
          });
          return {
            courseTitle: course.title,
            revenue: Number(result._sum.instructorShare || 0),
            students: result._count,
          };
        })
      );

      // Total students
      const totalStudents = await prisma.enrollment.count({
        where: { courseId: { in: courseIds } },
      });

      // Current month revenue
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const monthlyRevenueResult = await prisma.payment.aggregate({
        where: {
          courseId: { in: courseIds },
          status: 'COMPLETED',
          createdAt: { gte: startOfMonth },
        },
        _sum: { instructorShare: true },
      });

      sendSuccess(res, {
        totalRevenue,
        monthlyRevenue: Number(monthlyRevenueResult._sum.instructorShare || 0),
        totalStudents,
        totalCourses: courses.length,
        revenueByMonth: Object.entries(revenueByMonth).map(([month, revenue]) => ({
          month,
          revenue,
        })),
        revenueByCourse: revenueByCourse.filter((r) => r.revenue > 0 || r.students > 0),
      });
    } catch (error) {
      console.error('GetInstructorRevenue error:', error);
      sendError(res, 'Failed to fetch revenue data.');
    }
  }

  static async getPaymentHistory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const payments = await prisma.payment.findMany({
        where: { userId: req.user!.userId },
        include: {
          course: {
            select: { id: true, title: true, thumbnail: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      sendSuccess(res, payments);
    } catch (error) {
      console.error('GetPaymentHistory error:', error);
      sendError(res, 'Failed to fetch payment history.');
    }
  }
}
