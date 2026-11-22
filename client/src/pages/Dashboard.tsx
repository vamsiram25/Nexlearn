import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../stores/authStore';
import { enrollmentsApi } from '../services/api';
import {
  BookOpen, GraduationCap, Award, Clock, Users, DollarSign,
  Video, Plus, ArrowRight, TrendingUp
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const { data: enrollmentsRes } = useQuery({
    queryKey: ['my-enrollments'],
    queryFn: () => enrollmentsApi.getMyEnrollments(),
    enabled: user?.role === 'STUDENT',
  });

  const enrollments = enrollmentsRes?.data?.data ?? [];
  const completed = enrollments.filter((e: any) => e.status === 'COMPLETED').length;
  const inProgress = enrollments.filter((e: any) => e.status === 'ACTIVE').length;

  if (user?.role === 'ADMIN') {
    navigate('/admin/dashboard');
    return null;
  }

  if (user?.role === 'INSTRUCTOR') {
    navigate('/instructor/dashboard');
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
        <p className="text-gray-500 mt-1">Continue your learning journey</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Enrolled Courses', value: enrollments.length, icon: BookOpen, color: 'bg-blue-100 text-blue-600' },
          { label: 'In Progress', value: inProgress, icon: TrendingUp, color: 'bg-yellow-100 text-yellow-600' },
          { label: 'Completed', value: completed, icon: GraduationCap, color: 'bg-green-100 text-green-600' },
          { label: 'Certificates', value: completed, icon: Award, color: 'bg-purple-100 text-purple-600' },
        ].map((s) => (
          <div key={s.label} className="card p-5">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{s.value}</div>
            <div className="text-sm text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link to="/courses" className="card p-5 flex items-center gap-4 hover:border-primary-200 border border-transparent cursor-pointer group">
          <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center group-hover:bg-primary-200 transition-colors">
            <BookOpen className="w-6 h-6 text-primary-600" />
          </div>
          <div>
            <div className="font-semibold text-gray-900">Browse Courses</div>
            <div className="text-sm text-gray-500">Find your next course</div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 ml-auto group-hover:text-primary-600 transition-colors" />
        </Link>
        <Link to="/live-classes" className="card p-5 flex items-center gap-4 hover:border-primary-200 border border-transparent cursor-pointer group">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors">
            <Video className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <div className="font-semibold text-gray-900">Live Classes</div>
            <div className="text-sm text-gray-500">Join upcoming sessions</div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 ml-auto" />
        </Link>
        <Link to="/certificates" className="card p-5 flex items-center gap-4 hover:border-primary-200 border border-transparent cursor-pointer group">
          <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center group-hover:bg-yellow-200 transition-colors">
            <Award className="w-6 h-6 text-yellow-600" />
          </div>
          <div>
            <div className="font-semibold text-gray-900">My Certificates</div>
            <div className="text-sm text-gray-500">View & download</div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 ml-auto" />
        </Link>
      </div>

      {/* Current courses */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">My Courses</h2>
          <Link to="/my-enrollments" className="text-sm text-primary-600 hover:underline font-medium">View all</Link>
        </div>
        {enrollments.length === 0 ? (
          <div className="card p-12 text-center">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No courses yet</h3>
            <p className="text-gray-500 mb-4">Enroll in a course to get started.</p>
            <Link to="/courses" className="btn-primary inline-flex">Browse Courses</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {enrollments.slice(0, 6).map((enrollment: any) => (
              <div key={enrollment.id} className="card p-5">
                <div className="w-full h-28 bg-gradient-to-br from-primary-400 to-primary-700 rounded-lg mb-4 flex items-center justify-center">
                  <BookOpen className="w-10 h-10 text-white/70" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1 truncate">{enrollment.course?.title}</h3>
                <p className="text-sm text-gray-500 mb-3">{enrollment.course?.instructor?.name}</p>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-500">Progress</span>
                  <span className="text-xs font-medium text-gray-700">{enrollment.progressPct}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5 mb-4">
                  <div className="bg-primary-600 h-1.5 rounded-full" style={{ width: `${enrollment.progressPct}%` }} />
                </div>
                <Link to={`/courses/${enrollment.course?.id}/learn`} className="btn-primary w-full text-sm py-2 text-center block">
                  {enrollment.progressPct > 0 ? 'Continue Learning' : 'Start Learning'}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
