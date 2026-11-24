import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class CourseController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = String(req.query.page || '1');
      const limit = String(req.query.limit || '12');
      const search = req.query.search ? String(req.query.search) : undefined;
      const category = req.query.category ? String(req.query.category) : undefined;
      const level = req.query.level ? String(req.query.level) : undefined;
      const sortBy = String(req.query.sortBy || 'createdAt');
      const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const skip = (pageNum - 1) * limitNum;

      const where: any = {
        status: 'PUBLISHED',
        ...(search && {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }),
        ...(category && { category }),
        ...(level && { level }),
      };

      const [courses, total] = await Promise.all([
        prisma.course.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: { [sortBy]: sortOrder },
          include: {
            instructor: {
              select: { id: true, name: true, avatar: true },
            },
            _count: {
              select: { enrollments: true, modules: true },
            },
          },
        }),
        prisma.course.count({ where }),
      ]);

      sendSuccess(res, courses, undefined, 200, {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      });
    } catch (error) {
      console.error('GetAll courses error:', error);
      sendError(res, 'Failed to fetch courses.');
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const course = await prisma.course.findUnique({
        where: { id },
        include: {
          instructor: {
            select: { id: true, name: true, avatar: true, bio: true },
          },
          modules: {
            orderBy: { order: 'asc' },
            include: {
              lessons: {
                orderBy: { order: 'asc' },
                select: {
                  id: true,
                  title: true,
                  description: true,
                  duration: true,
                  order: true,
                  type: true,
                },
              },
              quizzes: {
                select: {
                  id: true,
                  title: true,
                  passingScore: true,
                  _count: { select: { questions: true } },
                },
              },
            },
          },
          _count: {
            select: { enrollments: true },
          },
        },
      });

      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      sendSuccess(res, course);
    } catch (error) {
      console.error('GetById course error:', error);
      sendError(res, 'Failed to fetch course.');
    }
  }

  static async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title, description, price, category, level } = req.body;

      const course = await prisma.course.create({
        data: {
          title,
          description,
          price: price || 0,
          category,
          level,
          instructorId: req.user!.userId,
        },
        include: {
          instructor: {
            select: { id: true, name: true, avatar: true },
          },
        },
      });

      sendSuccess(res, course, 'Course created successfully.', 201);
    } catch (error) {
      console.error('Create course error:', error);
      sendError(res, 'Failed to create course.');
    }
  }

  static async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const { title, description, price, category, level, status, thumbnail } = req.body;

      const course = await prisma.course.findUnique({ where: { id } });
      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      if (course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized to update this course.', 403);
        return;
      }

      const updated = await prisma.course.update({
        where: { id },
        data: { title, description, price, category, level, status, thumbnail },
        include: {
          instructor: { select: { id: true, name: true, avatar: true } },
        },
      });

      sendSuccess(res, updated, 'Course updated successfully.');
    } catch (error) {
      console.error('Update course error:', error);
      sendError(res, 'Failed to update course.');
    }
  }

  static async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);

      const course = await prisma.course.findUnique({ where: { id } });
      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      if (course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized to delete this course.', 403);
        return;
      }

      await prisma.course.delete({ where: { id } });
      sendSuccess(res, null, 'Course deleted successfully.');
    } catch (error) {
      console.error('Delete course error:', error);
      sendError(res, 'Failed to delete course.');
    }
  }

  static async getInstructorCourses(req: AuthRequest, res: Response): Promise<void> {
    try {
      const courses = await prisma.course.findMany({
        where: { instructorId: req.user!.userId },
        include: {
          _count: {
            select: { enrollments: true, modules: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      sendSuccess(res, courses);
    } catch (error) {
      console.error('GetInstructorCourses error:', error);
      sendError(res, 'Failed to fetch instructor courses.');
    }
  }

  static async addModule(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const { title } = req.body;

      const course = await prisma.course.findUnique({
        where: { id },
        include: { _count: { select: { modules: true } } },
      });

      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      if (course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const moduleCount = course._count.modules;
      const module = await prisma.module.create({
        data: {
          title,
          order: moduleCount + 1,
          courseId: id,
        },
      });

      sendSuccess(res, module, 'Module added successfully.', 201);
    } catch (error) {
      console.error('AddModule error:', error);
      sendError(res, 'Failed to add module.');
    }
  }

  static async addLesson(req: AuthRequest, res: Response): Promise<void> {
    try {
      const moduleId = String(req.params.moduleId);
      const { title, description, type, content } = req.body;

      const module = await prisma.module.findUnique({
        where: { id: moduleId },
        include: {
          course: true,
          _count: { select: { lessons: true } },
        },
      });

      if (!module) {
        sendError(res, 'Module not found.', 404);
        return;
      }

      if (module.course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const lesson = await prisma.lesson.create({
        data: {
          title,
          description,
          type: type || 'VIDEO',
          content,
          order: module._count.lessons + 1,
          moduleId,
        },
      });

      sendSuccess(res, lesson, 'Lesson added successfully.', 201);
    } catch (error) {
      console.error('AddLesson error:', error);
      sendError(res, 'Failed to add lesson.');
    }
  }

  static async uploadVideo(req: AuthRequest, res: Response): Promise<void> {
    try {
      const lessonId = String(req.params.lessonId);
      const file = req.file;

      if (!file) {
        sendError(res, 'No video file uploaded.', 400);
        return;
      }

      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        include: { module: { include: { course: true } } },
      });

      if (!lesson) {
        sendError(res, 'Lesson not found.', 404);
        return;
      }

      if (lesson.module.course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const videoUrl = `/uploads/${file.filename}`;
      const updated = await prisma.lesson.update({
        where: { id: lessonId },
        data: { videoUrl },
      });

      sendSuccess(res, updated, 'Video uploaded successfully.');
    } catch (error) {
      console.error('UploadVideo error:', error);
      sendError(res, 'Failed to upload video.');
    }
  }
}
