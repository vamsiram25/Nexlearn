import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { coursesApi, enrollmentsApi, paymentsApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { Course, Module } from '../types';
import toast from 'react-hot-toast';
import {
  BookOpen, ChevronDown, ChevronRight, Play, FileText,
  Users, Layers, Clock, Award, DollarSign, User, CheckCircle
} from 'lucide-react';

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [openModules, setOpenModules] = useState<Set<string>>(new Set());

  const { data, isLoading } = useQuery({
    queryKey: ['course', id],
    queryFn: () => coursesApi.getById(id!),
    enabled: !!id,
  });

  const { data: progressData } = useQuery({
    queryKey: ['progress', id],
    queryFn: () => enrollmentsApi.getCourseProgress(id!),
    enabled: !!id && isAuthenticated,
    retry: false,
  });

  const course: Course | undefined = data?.data?.data;
  const enrollment = progressData?.data?.data;
  const isEnrolled = !!enrollment;

  const enrollMutation = useMutation({
    mutationFn: () =>
      Number(course?.price) > 0
        ? paymentsApi.checkout(id!)
        : enrollmentsApi.enroll(id!),
    onSuccess: () => {
      toast.success('Enrolled successfully!');
      navigate(`/courses/${id}/learn`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Failed to enroll');
    },
  });

  const toggleModule = (moduleId: string) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/2 mb-4" />
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
        <div className="h-4 bg-gray-200 rounded w-2/3" />
      </div>
    );
  }

  if (!course) return <div className="text-center py-20 text-gray-500">Course not found.</div>;

  const totalLessons = course.modules?.reduce((acc, m) => acc + (m.lessons?.length ?? 0), 0) ?? 0;
  const totalDuration = course.modules?.reduce(
    (acc, m) => acc + (m.lessons?.reduce((a, l) => a + (l.duration ?? 0), 0) ?? 0), 0
  ) ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* Hero */}
          <div className="bg-gradient-to-br from-primary-600 to-primary-900 rounded-2xl p-8 text-white mb-6">
            <div className="flex flex-wrap gap-2 mb-3">
              {course.level && <span className="badge bg-white/20 text-white">{course.level}</span>}
              {course.category && <span className="badge bg-white/20 text-white">{course.category}</span>}
            </div>
            <h1 className="text-2xl font-bold mb-3">{course.title}</h1>
            <p className="text-primary-100 mb-4 leading-relaxed">{course.description}</p>
            <div className="flex items-center gap-4 text-sm text-primary-200 flex-wrap">
              <span className="flex items-center gap-1"><User className="w-4 h-4" /> {course.instructor?.name}</span>
              <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {course._count?.enrollments ?? 0} students</span>
              <span className="flex items-center gap-1"><Layers className="w-4 h-4" /> {course._count?.modules ?? 0} modules</span>
              <span className="flex items-center gap-1"><Play className="w-4 h-4" /> {totalLessons} lessons</span>
              {totalDuration > 0 && (
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {Math.round(totalDuration / 60)} min</span>
              )}
            </div>
          </div>

          {/* Curriculum */}
          <div className="card overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Course Curriculum</h2>
            </div>
            {course.modules?.map((module: Module) => (
              <div key={module.id} className="border-b border-gray-100 last:border-b-0">
                <button onClick={() => toggleModule(module.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left">
                  <div className="flex items-center gap-3">
                    {openModules.has(module.id) ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                    <span className="font-medium text-gray-900">{module.title}</span>
                  </div>
                  <span className="text-sm text-gray-500">{module.lessons?.length} lessons</span>
                </button>
                {openModules.has(module.id) && (
                  <div className="bg-gray-50">
                    {module.lessons?.map((lesson) => (
                      <div key={lesson.id} className="flex items-center gap-3 px-10 py-3 text-sm border-t border-gray-100 hover:bg-gray-100">
                        {lesson.type === 'VIDEO' ? (
                          <Play className="w-4 h-4 text-primary-500 flex-shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        )}
                        <span className="text-gray-700 flex-1">{lesson.title}</span>
                        {lesson.duration && (
                          <span className="text-gray-400">{Math.floor(lesson.duration / 60)}:{String(lesson.duration % 60).padStart(2, '0')}</span>
                        )}
                        {isEnrolled && <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />}
                      </div>
                    ))}
                    {module.quizzes?.map((quiz) => (
                      <div key={quiz.id} className="flex items-center gap-3 px-10 py-3 text-sm border-t border-gray-100">
                        <Award className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                        <span className="text-gray-700 flex-1">Quiz: {quiz.title}</span>
                        <span className="text-gray-400">{quiz._count?.questions ?? 0} questions</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Price card */}
          <div className="card p-6 sticky top-24">
            <div className="text-3xl font-bold text-gray-900 mb-4">
              {Number(course.price) === 0 ? (
                <span className="text-green-600">Free</span>
              ) : (
                <span>${Number(course.price).toFixed(2)}</span>
              )}
            </div>
            {isEnrolled ? (
              <Link to={`/courses/${id}/learn`} className="btn-primary w-full text-center block mb-3">
                Continue Learning
              </Link>
            ) : (
              <button onClick={() => {
                if (!isAuthenticated) { toast.error('Please login to enroll'); navigate('/login'); return; }
                enrollMutation.mutate();
              }}
                disabled={enrollMutation.isPending}
                className="btn-primary w-full mb-3">
                {enrollMutation.isPending ? 'Processing…' : Number(course.price) > 0 ? 'Enroll & Pay' : 'Enroll Free'}
              </button>
            )}
            <div className="space-y-2 text-sm text-gray-600 mt-4">
              <div className="flex items-center gap-2"><Play className="w-4 h-4 text-gray-400" /> {totalLessons} lessons</div>
              <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" /> {Math.round(totalDuration / 60)} minutes total</div>
              <div className="flex items-center gap-2"><Award className="w-4 h-4 text-gray-400" /> Certificate on completion</div>
            </div>
          </div>

          {/* Instructor */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Instructor</h3>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-lg">
                {course.instructor?.name?.[0]}
              </div>
              <div>
                <div className="font-medium text-gray-900">{course.instructor?.name}</div>
              </div>
            </div>
            {course.instructor?.bio && (
              <p className="text-sm text-gray-500 leading-relaxed">{course.instructor.bio}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
