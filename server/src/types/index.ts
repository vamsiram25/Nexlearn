import { Role } from '@prisma/client';
import { Request } from 'express';

export interface JwtPayload {
  userId: string;
  email: string;
  role: Role;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CourseFilters extends PaginationQuery {
  category?: string;
  level?: string;
  status?: string;
  minPrice?: string;
  maxPrice?: string;
  instructorId?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface RevenueStats {
  totalRevenue: number;
  monthlyRevenue: number;
  totalStudents: number;
  totalCourses: number;
  revenueByMonth: { month: string; revenue: number }[];
  revenueByCourse: { courseTitle: string; revenue: number; students: number }[];
}
