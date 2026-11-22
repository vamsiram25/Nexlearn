import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CourseList from './pages/CourseList';
import CourseDetail from './pages/CourseDetail';
import CourseLearn from './pages/CourseLearn';
import CourseCreate from './pages/CourseCreate';
import MyEnrollments from './pages/MyEnrollments';
import QuizPage from './pages/QuizPage';
import LiveClassRoom from './pages/LiveClassRoom';
import LiveClassList from './pages/LiveClassList';
import Certificates from './pages/Certificates';
import InstructorDashboard from './pages/InstructorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Profile from './pages/Profile';

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/courses" element={<Layout><CourseList /></Layout>} />
      <Route path="/courses/:id" element={<Layout><CourseDetail /></Layout>} />

      {/* Protected Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>
      } />
      <Route path="/courses/:id/learn" element={
        <ProtectedRoute><CourseLearn /></ProtectedRoute>
      } />
      <Route path="/my-enrollments" element={
        <ProtectedRoute><Layout><MyEnrollments /></Layout></ProtectedRoute>
      } />
      <Route path="/quiz/:id" element={
        <ProtectedRoute><Layout><QuizPage /></Layout></ProtectedRoute>
      } />
      <Route path="/live-classes" element={
        <ProtectedRoute><Layout><LiveClassList /></Layout></ProtectedRoute>
      } />
      <Route path="/live-classes/:id" element={
        <ProtectedRoute><LiveClassRoom /></ProtectedRoute>
      } />
      <Route path="/certificates" element={
        <ProtectedRoute><Layout><Certificates /></Layout></ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute><Layout><Profile /></Layout></ProtectedRoute>
      } />

      {/* Instructor Routes */}
      <Route path="/instructor/dashboard" element={
        <ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}><Layout><InstructorDashboard /></Layout></ProtectedRoute>
      } />
      <Route path="/instructor/courses/create" element={
        <ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}><Layout><CourseCreate /></Layout></ProtectedRoute>
      } />

      {/* Admin Routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute roles={['ADMIN']}><Layout><AdminDashboard /></Layout></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
