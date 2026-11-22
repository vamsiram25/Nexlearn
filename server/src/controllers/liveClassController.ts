import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class LiveClassController {
  static async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title, description, scheduledAt, duration, courseId } = req.body;

      const course = await prisma.course.findUnique({ where: { id: courseId } });
      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      if (course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const liveClass = await prisma.liveClass.create({
        data: {
          title,
          description,
          scheduledAt: new Date(scheduledAt),
          duration: duration || 60,
          roomId: `room-${uuidv4().slice(0, 8)}`,
          courseId,
          instructorId: req.user!.userId,
        },
        include: {
          course: { select: { id: true, title: true } },
          instructor: { select: { id: true, name: true, avatar: true } },
        },
      });

      sendSuccess(res, liveClass, 'Live class scheduled successfully.', 201);
    } catch (error) {
      console.error('Create live class error:', error);
      sendError(res, 'Failed to create live class.');
    }
  }

  static async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { courseId, status } = req.query;

      const where: any = {};
      if (courseId) where.courseId = courseId;
      if (status) where.status = status;

      const liveClasses = await prisma.liveClass.findMany({
        where,
        include: {
          course: { select: { id: true, title: true } },
          instructor: { select: { id: true, name: true, avatar: true } },
          _count: { select: { chatMessages: true } },
        },
        orderBy: { scheduledAt: 'asc' },
      });

      sendSuccess(res, liveClasses);
    } catch (error) {
      console.error('GetAll live classes error:', error);
      sendError(res, 'Failed to fetch live classes.');
    }
  }

  static async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const liveClass = await prisma.liveClass.findUnique({
        where: { id: req.params.id },
        include: {
          course: { select: { id: true, title: true } },
          instructor: { select: { id: true, name: true, avatar: true } },
          chatMessages: {
            include: {
              user: { select: { id: true, name: true, avatar: true } },
            },
            orderBy: { sentAt: 'asc' },
            take: 100,
          },
        },
      });

      if (!liveClass) {
        sendError(res, 'Live class not found.', 404);
        return;
      }

      sendSuccess(res, liveClass);
    } catch (error) {
      console.error('GetById live class error:', error);
      sendError(res, 'Failed to fetch live class.');
    }
  }

  static async updateStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const liveClass = await prisma.liveClass.findUnique({ where: { id } });
      if (!liveClass) {
        sendError(res, 'Live class not found.', 404);
        return;
      }

      if (liveClass.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const updated = await prisma.liveClass.update({
        where: { id },
        data: { status },
      });

      sendSuccess(res, updated, 'Live class status updated.');
    } catch (error) {
      console.error('UpdateStatus error:', error);
      sendError(res, 'Failed to update live class status.');
    }
  }

  static async join(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const liveClass = await prisma.liveClass.findUnique({
        where: { id },
        include: { course: true },
      });

      if (!liveClass) {
        sendError(res, 'Live class not found.', 404);
        return;
      }

      // Verify enrollment (instructors and admins can always join)
      if (req.user!.role === 'STUDENT') {
        const enrollment = await prisma.enrollment.findUnique({
          where: {
            userId_courseId: {
              userId: req.user!.userId,
              courseId: liveClass.courseId,
            },
          },
        });

        if (!enrollment) {
          sendError(res, 'Not enrolled in this course.', 403);
          return;
        }
      }

      // In production: generate LiveKit token here
      // const token = generateLiveKitToken(req.user!, liveClass.roomId);

      sendSuccess(res, {
        roomId: liveClass.roomId,
        // token,
        liveClass,
      }, 'Joined live class.');
    } catch (error) {
      console.error('Join live class error:', error);
      sendError(res, 'Failed to join live class.');
    }
  }
}
