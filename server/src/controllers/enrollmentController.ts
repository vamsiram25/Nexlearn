import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class EnrollmentController {
  static async enroll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { courseId } = req.params;
      const userId = req.user!.userId;

      const course = await prisma.course.findUnique({ where: { id: courseId } });
      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      if (course.status !== 'PUBLISHED') {
        sendError(res, 'Course is not available for enrollment.', 400);
        return;
      }

      const existing = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });

      if (existing) {
        sendError(res, 'Already enrolled in this course.', 409);
        return;
      }

      // For paid courses, check payment (simplified — in production, enforce Stripe checkout)
      if (Number(course.price) > 0) {
        const payment = await prisma.payment.findFirst({
          where: { userId, courseId, status: 'COMPLETED' },
        });
        if (!payment) {
          sendError(res, 'Payment required to enroll in this course.', 402);
          return;
        }
      }

      const enrollment = await prisma.enrollment.create({
        data: { userId, courseId },
        include: {
          course: {
            select: { id: true, title: true, thumbnail: true },
          },
        },
      });

      sendSuccess(res, enrollment, 'Enrolled successfully.', 201);
    } catch (error) {
      console.error('Enroll error:', error);
      sendError(res, 'Failed to enroll.');
    }
  }

  static async getMyEnrollments(req: AuthRequest, res: Response): Promise<void> {
    try {
      const enrollments = await prisma.enrollment.findMany({
        where: { userId: req.user!.userId },
        include: {
          course: {
            include: {
              instructor: {
                select: { id: true, name: true, avatar: true },
              },
              _count: { select: { modules: true } },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      });

      sendSuccess(res, enrollments);
    } catch (error) {
      console.error('GetMyEnrollments error:', error);
      sendError(res, 'Failed to fetch enrollments.');
    }
  }

  static async updateProgress(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { lessonId } = req.params;
      const { completed, watchTime } = req.body;
      const userId = req.user!.userId;

      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        include: { module: { include: { course: true } } },
      });

      if (!lesson) {
        sendError(res, 'Lesson not found.', 404);
        return;
      }

      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId: lesson.module.course.id,
          },
        },
      });

      if (!enrollment) {
        sendError(res, 'Not enrolled in this course.', 403);
        return;
      }

      const progress = await prisma.progress.upsert({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: enrollment.id,
            lessonId,
          },
        },
        create: {
          enrollmentId: enrollment.id,
          lessonId,
          completed: completed || false,
          watchTime: watchTime || 0,
          completedAt: completed ? new Date() : null,
        },
        update: {
          completed: completed || undefined,
          watchTime: watchTime ? { increment: watchTime } : undefined,
          completedAt: completed ? new Date() : undefined,
        },
      });

      // Recalculate enrollment progress percentage
      const course = lesson.module.course;
      const totalLessons = await prisma.lesson.count({
        where: { module: { courseId: course.id } },
      });
      const completedLessons = await prisma.progress.count({
        where: {
          enrollmentId: enrollment.id,
          completed: true,
        },
      });

      const progressPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: {
          progressPct,
          status: progressPct === 100 ? 'COMPLETED' : 'ACTIVE',
          completedAt: progressPct === 100 ? new Date() : null,
        },
      });

      sendSuccess(res, { progress, progressPct }, 'Progress updated.');
    } catch (error) {
      console.error('UpdateProgress error:', error);
      sendError(res, 'Failed to update progress.');
    }
  }

  static async getCourseProgress(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { courseId } = req.params;
      const userId = req.user!.userId;

      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
        include: {
          progress: {
            include: {
              lesson: {
                select: { id: true, title: true, type: true, order: true },
              },
            },
          },
        },
      });

      if (!enrollment) {
        sendError(res, 'Not enrolled in this course.', 404);
        return;
      }

      sendSuccess(res, enrollment);
    } catch (error) {
      console.error('GetCourseProgress error:', error);
      sendError(res, 'Failed to fetch course progress.');
    }
  }
}
