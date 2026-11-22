export interface User {
  id: string;
  email: string;
  name: string;
  role: 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
  avatar?: string;
  bio?: string;
  createdAt: string;
  _count?: {
    courses: number;
    enrollments: number;
    certificates: number;
  };
}

export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  price: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  category?: string;
  level?: string;
  instructorId: string;
  instructor: {
    id: string;
    name: string;
    avatar?: string;
    bio?: string;
  };
  modules?: Module[];
  _count?: {
    enrollments: number;
    modules: number;
  };
  createdAt: string;
}

export interface Module {
  id: string;
  title: string;
  order: number;
  courseId: string;
  lessons: Lesson[];
  quizzes?: QuizSummary[];
}

export interface Lesson {
  id: string;
  title: string;
  description?: string;
  content?: string;
  videoUrl?: string;
  hlsUrl?: string;
  duration?: number;
  order: number;
  type: 'VIDEO' | 'TEXT' | 'RESOURCE';
  moduleId: string;
}

export interface Enrollment {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DROPPED';
  progressPct: number;
  enrolledAt: string;
  completedAt?: string;
  userId: string;
  courseId: string;
  course: Course;
  progress?: Progress[];
}

export interface Progress {
  id: string;
  completed: boolean;
  watchTime: number;
  completedAt?: string;
  enrollmentId: string;
  lessonId: string;
  lesson?: Lesson;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  passingScore: number;
  timeLimit?: number;
  courseId: string;
  course?: { id: string; title: string };
  questions: Question[];
  _count?: { attempts: number };
}

export interface QuizSummary {
  id: string;
  title: string;
  passingScore: number;
  _count?: { questions: number };
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctOption?: number;
  points: number;
  explanation?: string;
  order: number;
}

export interface QuizAttempt {
  id: string;
  score: number;
  totalScore: number;
  percentage: number;
  passed: boolean;
  startedAt: string;
  finishedAt?: string;
  answers: AnswerResult[];
}

export interface AnswerResult {
  id: string;
  selectedOption: number;
  isCorrect: boolean;
  question: Question;
}

export interface LiveClass {
  id: string;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: number;
  roomId: string;
  status: 'SCHEDULED' | 'LIVE' | 'ENDED';
  courseId: string;
  course: { id: string; title: string };
  instructor: { id: string; name: string; avatar?: string };
  chatMessages?: ChatMessage[];
  _count?: { chatMessages: number };
}

export interface ChatMessage {
  id: string;
  content: string;
  sentAt: string;
  userId: string;
  user: { id: string; name: string; avatar?: string };
}

export interface Certificate {
  id: string;
  certificateNo: string;
  certificateUrl?: string;
  issuedAt: string;
  userId: string;
  courseId: string;
  course: {
    id: string;
    title: string;
    thumbnail?: string;
    instructor: { name: string };
  };
}

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'REFUNDED' | 'FAILED';
  createdAt: string;
  course: { id: string; title: string; thumbnail?: string };
}

export interface RevenueData {
  totalRevenue: number;
  monthlyRevenue: number;
  totalStudents: number;
  totalCourses: number;
  revenueByMonth: { month: string; revenue: number }[];
  revenueByCourse: { courseTitle: string; revenue: number; students: number }[];
}

export interface AdminDashboard {
  stats: {
    totalUsers: number;
    totalCourses: number;
    totalEnrollments: number;
    totalRevenue: number;
  };
  recentUsers: User[];
  recentEnrollments: any[];
  usersByRole: { role: string; count: number }[];
  coursesByStatus: { status: string; count: number }[];
  signupsByMonth: { month: string; count: number }[];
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
