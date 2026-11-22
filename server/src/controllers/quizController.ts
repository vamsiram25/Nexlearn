import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class QuizController {
  static async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title, description, passingScore, timeLimit, courseId, moduleId, questions } = req.body;

      const course = await prisma.course.findUnique({ where: { id: courseId } });
      if (!course) {
        sendError(res, 'Course not found.', 404);
        return;
      }

      if (course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const quiz = await prisma.quiz.create({
        data: {
          title,
          description,
          passingScore: passingScore || 70,
          timeLimit,
          courseId,
          moduleId,
          questions: {
            create: questions.map((q: any, index: number) => ({
              text: q.text,
              options: q.options,
              correctOption: q.correctOption,
              points: q.points || 1,
              explanation: q.explanation,
              order: index + 1,
            })),
          },
        },
        include: {
          questions: { orderBy: { order: 'asc' } },
        },
      });

      sendSuccess(res, quiz, 'Quiz created successfully.', 201);
    } catch (error) {
      console.error('Create quiz error:', error);
      sendError(res, 'Failed to create quiz.');
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const quiz = await prisma.quiz.findUnique({
        where: { id: req.params.id },
        include: {
          questions: {
            orderBy: { order: 'asc' },
            select: {
              id: true,
              text: true,
              options: true,
              points: true,
              order: true,
              // Don't send correctOption to students
            },
          },
          course: {
            select: { id: true, title: true },
          },
          _count: { select: { attempts: true } },
        },
      });

      if (!quiz) {
        sendError(res, 'Quiz not found.', 404);
        return;
      }

      sendSuccess(res, quiz);
    } catch (error) {
      console.error('GetById quiz error:', error);
      sendError(res, 'Failed to fetch quiz.');
    }
  }

  static async submitAttempt(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { answers } = req.body; // Array of { questionId, selectedOption }
      const userId = req.user!.userId;

      const quiz = await prisma.quiz.findUnique({
        where: { id },
        include: { questions: true },
      });

      if (!quiz) {
        sendError(res, 'Quiz not found.', 404);
        return;
      }

      // Check enrollment
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: quiz.courseId } },
      });

      if (!enrollment) {
        sendError(res, 'Not enrolled in this course.', 403);
        return;
      }

      // Grade the quiz
      let score = 0;
      let totalScore = 0;
      const gradedAnswers = answers.map((answer: { questionId: string; selectedOption: number }) => {
        const question = quiz.questions.find((q) => q.id === answer.questionId);
        if (!question) return null;

        totalScore += question.points;
        const isCorrect = answer.selectedOption === question.correctOption;
        if (isCorrect) score += question.points;

        return {
          questionId: answer.questionId,
          selectedOption: answer.selectedOption,
          isCorrect,
        };
      }).filter(Boolean);

      const percentage = totalScore > 0 ? Math.round((score / totalScore) * 100) : 0;
      const passed = percentage >= quiz.passingScore;

      const attempt = await prisma.quizAttempt.create({
        data: {
          userId,
          quizId: id,
          score,
          totalScore,
          percentage,
          passed,
          finishedAt: new Date(),
          answers: {
            create: gradedAnswers as any[],
          },
        },
        include: {
          answers: {
            include: {
              question: {
                select: {
                  id: true,
                  text: true,
                  options: true,
                  correctOption: true,
                  explanation: true,
                  points: true,
                },
              },
            },
          },
        },
      });

      sendSuccess(res, {
        attempt,
        score,
        totalScore,
        percentage,
        passed,
      }, passed ? 'Quiz passed!' : 'Quiz not passed. Try again.');
    } catch (error) {
      console.error('SubmitAttempt error:', error);
      sendError(res, 'Failed to submit quiz.');
    }
  }

  static async getAttempts(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;

      const attempts = await prisma.quizAttempt.findMany({
        where: { quizId: id, userId },
        include: {
          answers: {
            include: {
              question: {
                select: { id: true, text: true, options: true, correctOption: true, explanation: true },
              },
            },
          },
        },
        orderBy: { startedAt: 'desc' },
      });

      sendSuccess(res, attempts);
    } catch (error) {
      console.error('GetAttempts error:', error);
      sendError(res, 'Failed to fetch quiz attempts.');
    }
  }

  static async getCourseQuizzes(req: Request, res: Response): Promise<void> {
    try {
      const { courseId } = req.params;

      const quizzes = await prisma.quiz.findMany({
        where: { courseId },
        include: {
          _count: { select: { questions: true, attempts: true } },
        },
        orderBy: { createdAt: 'asc' },
      });

      sendSuccess(res, quizzes);
    } catch (error) {
      console.error('GetCourseQuizzes error:', error);
      sendError(res, 'Failed to fetch quizzes.');
    }
  }
}
