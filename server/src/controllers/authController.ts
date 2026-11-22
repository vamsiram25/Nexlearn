import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma';
import { generateToken } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, name, role } = req.body;

      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        sendError(res, 'Email already registered.', 409);
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: role || 'STUDENT',
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatar: true,
          createdAt: true,
        },
      });

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      sendSuccess(res, { user, token }, 'Registration successful.', 201);
    } catch (error) {
      console.error('Register error:', error);
      sendError(res, 'Registration failed.');
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        sendError(res, 'Invalid email or password.', 401);
        return;
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        sendError(res, 'Invalid email or password.', 401);
        return;
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      sendSuccess(res, {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          avatar: user.avatar,
          bio: user.bio,
        },
        token,
      }, 'Login successful.');
    } catch (error) {
      console.error('Login error:', error);
      sendError(res, 'Login failed.');
    }
  }

  static async getMe(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatar: true,
          bio: true,
          createdAt: true,
          _count: {
            select: {
              courses: true,
              enrollments: true,
              certificates: true,
            },
          },
        },
      });

      if (!user) {
        sendError(res, 'User not found.', 404);
        return;
      }

      sendSuccess(res, user);
    } catch (error) {
      console.error('GetMe error:', error);
      sendError(res, 'Failed to fetch user profile.');
    }
  }

  static async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { name, bio, avatar } = req.body;

      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data: { name, bio, avatar },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatar: true,
          bio: true,
        },
      });

      sendSuccess(res, user, 'Profile updated successfully.');
    } catch (error) {
      console.error('UpdateProfile error:', error);
      sendError(res, 'Failed to update profile.');
    }
  }
}
