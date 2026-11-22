import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; name: string; role?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: { name?: string; bio?: string }) =>
    api.put('/auth/profile', data),
};

// Courses API
export const coursesApi = {
  getAll: (params?: Record<string, string>) =>
    api.get('/courses', { params }),
  getById: (id: string) => api.get(`/courses/${id}`),
  create: (data: any) => api.post('/courses', data),
  update: (id: string, data: any) => api.put(`/courses/${id}`, data),
  delete: (id: string) => api.delete(`/courses/${id}`),
  getInstructorCourses: () => api.get('/courses/instructor/my-courses'),
  addModule: (courseId: string, data: { title: string }) =>
    api.post(`/courses/${courseId}/modules`, data),
  addLesson: (moduleId: string, data: any) =>
    api.post(`/courses/modules/${moduleId}/lessons`, data),
  uploadVideo: (lessonId: string, formData: FormData) =>
    api.post(`/courses/lessons/${lessonId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Enrollments API
export const enrollmentsApi = {
  enroll: (courseId: string) => api.post(`/enrollments/${courseId}/enroll`),
  getMyEnrollments: () => api.get('/enrollments/my-enrollments'),
  updateProgress: (lessonId: string, data: { completed?: boolean; watchTime?: number }) =>
    api.post(`/enrollments/progress/${lessonId}`, data),
  getCourseProgress: (courseId: string) =>
    api.get(`/enrollments/progress/${courseId}`),
};

// Quizzes API
export const quizzesApi = {
  create: (data: any) => api.post('/quizzes', data),
  getById: (id: string) => api.get(`/quizzes/${id}`),
  getCourseQuizzes: (courseId: string) => api.get(`/quizzes/course/${courseId}`),
  submitAttempt: (quizId: string, answers: any[]) =>
    api.post(`/quizzes/${quizId}/attempt`, { answers }),
  getAttempts: (quizId: string) => api.get(`/quizzes/${quizId}/attempts`),
};

// Live Classes API
export const liveClassesApi = {
  getAll: (params?: Record<string, string>) =>
    api.get('/live-classes', { params }),
  getById: (id: string) => api.get(`/live-classes/${id}`),
  create: (data: any) => api.post('/live-classes', data),
  updateStatus: (id: string, status: string) =>
    api.patch(`/live-classes/${id}/status`, { status }),
  join: (id: string) => api.post(`/live-classes/${id}/join`),
};

// Certificates API
export const certificatesApi = {
  generate: (courseId: string) => api.post(`/certificates/${courseId}/generate`),
  download: (id: string) => api.get(`/certificates/download/${id}`, { responseType: 'blob' }),
  getMyCertificates: () => api.get('/certificates/my-certificates'),
};

// Payments API
export const paymentsApi = {
  checkout: (courseId: string) => api.post('/payments/checkout', { courseId }),
  getHistory: () => api.get('/payments/history'),
  getRevenue: () => api.get('/payments/revenue'),
};

// Admin API
export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params?: Record<string, string>) =>
    api.get('/admin/users', { params }),
  updateUserRole: (userId: string, role: string) =>
    api.patch(`/admin/users/${userId}/role`, { role }),
};
