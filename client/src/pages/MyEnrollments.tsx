import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  BookOpen,
  GraduationCap,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  Search,
  Sparkles,
  Play,
  RotateCcw,
  Layers,
  AlertCircle,
  RefreshCw,
  X,
  TrendingUp,
  FolderOpen
} from 'lucide-react';
import { Enrollment } from '../types';
import { enrollmentsApi, certificatesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';

type TabType = 'all' | 'in-progress' | 'completed';

// Category color and theme resolver
const getCategoryTheme = (category?: string) => {
  const cat = category?.toLowerCase() || '';
  if (cat.includes('dev') || cat.includes('code') || cat.includes('tech') || cat.includes('software')) {
    return {
      badge: 'bg-blue-50 text-blue-700 border-blue-200',
      gradient: 'from-blue-600 to-indigo-700',
      accent: 'text-blue-600',
    };
  }
  if (cat.includes('design') || cat.includes('ui') || cat.includes('art') || cat.includes('ux')) {
    return {
      badge: 'bg-purple-50 text-purple-700 border-purple-200',
      gradient: 'from-purple-600 to-pink-600',
      accent: 'text-purple-600',
    };
  }
  if (cat.includes('business') || cat.includes('market') || cat.includes('finance')) {
    return {
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      gradient: 'from-amber-600 to-orange-600',
      accent: 'text-amber-600',
    };
  }
  if (cat.includes('data') || cat.includes('ai') || cat.includes('machine') || cat.includes('science')) {
    return {
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      gradient: 'from-emerald-600 to-teal-700',
      accent: 'text-emerald-600',
    };
  }
  return {
    badge: 'bg-primary-50 text-primary-700 border-primary-200',
    gradient: 'from-primary-600 to-indigo-700',
    accent: 'text-primary-600',
  };
};

// Course thumbnail component with graceful fallback
function CourseThumbnail({
  thumbnail,
  title,
  category,
}: {
  thumbnail?: string;
  title: string;
  category?: string;
}) {
  const [imageError, setImageError] = useState(false);
  const theme = getCategoryTheme(category);

  if (thumbnail && !imageError) {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
        <img
          src={thumbnail}
          alt={title}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden bg-gradient-to-br ${theme.gradient} flex flex-col justify-between p-4 text-white select-none`}
    >
      <div className="flex justify-between items-start z-10">
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-white/20 backdrop-blur-sm text-white border border-white/20 shadow-sm">
          {category || 'Course'}
        </span>
        <GraduationCap className="w-5 h-5 text-white/50" />
      </div>

      <div className="space-y-1 z-10">
        <p className="text-white/70 text-[11px] font-semibold uppercase tracking-wider">NexLearn Academy</p>
        <p className="text-white font-bold text-sm sm:text-base line-clamp-2 leading-snug drop-shadow-sm">
          {title}
        </p>
      </div>

      {/* Decorative blurred backdrops */}
      <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
      <div className="absolute -left-4 -top-4 w-20 h-20 rounded-full bg-black/10 blur-lg pointer-events-none" />
    </div>
  );
}

export default function MyEnrollments() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [generatingCourseId, setGeneratingCourseId] = useState<string | null>(null);

  // Fetch enrollments using react-query
  const {
    data: enrollments = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Enrollment[]>({
    queryKey: ['my-enrollments'],
    queryFn: async () => {
      const response = await enrollmentsApi.getMyEnrollments();
      // Server response format: { success: true, data: Enrollment[] }
      if (response && response.data) {
        if (Array.isArray(response.data.data)) {
          return response.data.data;
        }
        if (Array.isArray(response.data)) {
          return response.data;
        }
      }
      return [];
    },
  });

  // Certificate generation mutation
  const generateCertificateMutation = useMutation({
    mutationFn: (courseId: string) => certificatesApi.generate(courseId),
    onMutate: (courseId) => {
      setGeneratingCourseId(courseId);
    },
    onSuccess: () => {
      toast.success('Certificate generated successfully! Redirecting to certificates...');
      queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['my-certificates'] });
      navigate('/certificates');
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        'Failed to generate certificate. Please ensure all lessons are completed.';
      toast.error(message);
    },
    onSettled: () => {
      setGeneratingCourseId(null);
    },
  });

  const handleGenerateCertificate = (courseId: string) => {
    generateCertificateMutation.mutate(courseId);
  };

  // Helper for helper initials
  const getInitials = (name?: string) => {
    if (!name) return 'IN';
    return name
      .trim()
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Statistics counts
  const totalCount = enrollments.length;

  const inProgressCount = useMemo(() => {
    return enrollments.filter(
      (item) => item.status === 'ACTIVE' && (item.progressPct ?? 0) < 100
    ).length;
  }, [enrollments]);

  const completedCount = useMemo(() => {
    return enrollments.filter(
      (item) => item.status === 'COMPLETED' || (item.progressPct ?? 0) >= 100
    ).length;
  }, [enrollments]);

  const averageProgress = useMemo(() => {
    if (enrollments.length === 0) return 0;
    const sum = enrollments.reduce((acc, curr) => acc + (curr.progressPct || 0), 0);
    return Math.round(sum / enrollments.length);
  }, [enrollments]);

  // Filtered enrollments based on tab and search
  const filteredEnrollments = useMemo(() => {
    return enrollments.filter((enrollment) => {
      const isCompleted =
        enrollment.status === 'COMPLETED' || (enrollment.progressPct ?? 0) >= 100;

      // Tab filter
      if (activeTab === 'in-progress' && isCompleted) return false;
      if (activeTab === 'completed' && !isCompleted) return false;

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = enrollment.course?.title?.toLowerCase().includes(query);
        const instructorMatch = enrollment.course?.instructor?.name?.toLowerCase().includes(query);
        const categoryMatch = enrollment.course?.category?.toLowerCase().includes(query);

        if (!titleMatch && !instructorMatch && !categoryMatch) {
          return false;
        }
      }

      return true;
    });
  }, [enrollments, activeTab, searchQuery]);

  return (
    <div className="space-y-8 pb-12">
      {/* Header Section */}
      <div className="bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-primary-600 text-sm font-semibold tracking-wide uppercase">
              <GraduationCap className="w-4 h-4" />
              <span>Student Learning Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              My Courses
            </h1>
            <p className="text-sm sm:text-base text-gray-600 max-w-2xl">
              Track your enrolled courses, pick up where you left off, and claim your verified certificates.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors border border-primary-200/60"
            >
              <BookOpen className="w-4 h-4 text-primary-600" />
              <span>Explore More Courses</span>
            </Link>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-gray-100">
          <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Enrolled</p>
              <p className="text-xl font-bold text-gray-900">{totalCount}</p>
            </div>
          </div>

          <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">In Progress</p>
              <p className="text-xl font-bold text-gray-900">{inProgressCount}</p>
            </div>
          </div>

          <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Completed</p>
              <p className="text-xl font-bold text-gray-900">{completedCount}</p>
            </div>
          </div>

          <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Avg. Completion</p>
              <p className="text-xl font-bold text-gray-900">{averageProgress}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Tabs: All, In Progress, Completed */}
        <div className="inline-flex p-1 bg-gray-100 rounded-xl max-w-full overflow-x-auto shadow-inner">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>All</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === 'all'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('in-progress')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
              activeTab === 'in-progress'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>In Progress</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === 'in-progress'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {inProgressCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
              activeTab === 'completed'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>Completed</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === 'completed'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {completedCount}
            </span>
          </button>
        </div>

        {/* Search bar */}
        <div className="relative w-full sm:w-72 md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your courses..."
            className="w-full pl-10 pr-9 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Loading State Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse flex flex-col"
            >
              <div className="aspect-video w-full bg-gray-200" />
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="h-3 bg-gray-200 rounded w-1/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/6" />
                  </div>
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="flex items-center gap-2 pt-2">
                    <div className="w-7 h-7 rounded-full bg-gray-200" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <div className="h-2 bg-gray-200 rounded-full w-full" />
                  <div className="h-10 bg-gray-200 rounded-xl w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-red-900">Unable to load enrollments</h3>
            <p className="text-sm text-red-700 mt-1">
              {(error as any)?.message || 'There was an issue fetching your courses. Please try again.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white font-medium text-sm hover:bg-red-700 transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* Empty State - No enrollments at all */}
      {!isLoading && !isError && enrollments.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200/80 p-12 text-center max-w-xl mx-auto shadow-sm space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center mx-auto border border-primary-100 shadow-sm">
            <FolderOpen className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-gray-900">No enrolled courses yet</h3>
            <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
              You haven't enrolled in any courses yet. Explore our wide range of interactive courses to kickstart your journey.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white bg-primary-600 hover:bg-primary-700 transition-colors shadow-sm hover:shadow"
          >
            <BookOpen className="w-4 h-4" />
            <span>Browse All Courses</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      )}

      {/* Filtered Empty State - Tab or search query returned no results */}
      {!isLoading && !isError && enrollments.length > 0 && filteredEnrollments.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200/80 p-10 text-center max-w-md mx-auto shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">No courses match your filter</h3>
            <p className="text-sm text-gray-500 mt-1">
              {searchQuery
                ? `No results found for "${searchQuery}". Try a different keyword.`
                : activeTab === 'completed'
                ? "You haven't completed any courses yet. Finish your in-progress courses to earn certificates!"
                : "No courses currently in progress. Great job or start something new!"}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Clear Search
              </button>
            )}
            {activeTab !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="px-4 py-2 rounded-xl text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors"
              >
                View All Courses
              </button>
            )}
          </div>
        </div>
      )}

      {/* Course Cards Grid */}
      {!isLoading && !isError && filteredEnrollments.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredEnrollments.map((enrollment) => {
            const course = enrollment.course;
            const courseId = course?.id || enrollment.courseId;
            const rawProgress = enrollment.progressPct ?? 0;
            const progressValue = Math.min(100, Math.max(0, Math.round(rawProgress)));
            const isCompleted =
              enrollment.status === 'COMPLETED' || progressValue >= 100;
            const isGeneratingThis = generatingCourseId === courseId;

            return (
              <div
                key={enrollment.id}
                className="group bg-white rounded-2xl border border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
              >
                {/* Course Thumbnail & Status Badge */}
                <div className="relative">
                  <Link to={`/courses/${courseId}/learn`} className="block">
                    <CourseThumbnail
                      thumbnail={course?.thumbnail}
                      title={course?.title || 'Untitled Course'}
                      category={course?.category}
                    />
                  </Link>

                  {/* Status Badge */}
                  <div className="absolute top-3 right-3 z-10 pointer-events-none">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow-md">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-600 text-white shadow-md">
                        <Clock className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    {/* Category & Modules meta */}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="font-semibold text-primary-600 uppercase tracking-wider text-[11px]">
                        {course?.category || 'General'}
                      </span>
                      {course?._count?.modules !== undefined && (
                        <span className="inline-flex items-center gap-1 text-gray-500">
                          <Layers className="w-3.5 h-3.5 text-gray-400" />
                          {course._count.modules} {course._count.modules === 1 ? 'Module' : 'Modules'}
                        </span>
                      )}
                    </div>

                    {/* Course Title */}
                    <h3 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
                      <Link to={`/courses/${courseId}/learn`} title={course?.title}>
                        {course?.title || 'Untitled Course'}
                      </Link>
                    </h3>

                    {/* Instructor Info */}
                    <div className="flex items-center gap-2.5 pt-1">
                      {course?.instructor?.avatar ? (
                        <img
                          src={course.instructor.avatar}
                          alt={course.instructor.name}
                          className="w-7 h-7 rounded-full object-cover ring-1 ring-gray-200"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-primary-600 to-indigo-600 text-white font-semibold text-[11px] flex items-center justify-center shadow-sm shrink-0">
                          {getInitials(course?.instructor?.name)}
                        </div>
                      )}
                      <span className="text-xs text-gray-600 font-medium truncate">
                        {course?.instructor?.name || 'NexLearn Instructor'}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar with Percentage */}
                  <div className="space-y-2 pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-600">Course Progress</span>
                      <span className="font-bold text-gray-900">{progressValue}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isCompleted
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                            : 'bg-gradient-to-r from-primary-500 to-blue-600'
                        }`}
                        style={{ width: `${progressValue}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2 space-y-2">
                    {/* Continue Learning button (always links to /courses/:id/learn) */}
                    <Link
                      to={`/courses/${courseId}/learn`}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm hover:shadow ${
                        isCompleted
                          ? 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          : 'bg-primary-600 text-white hover:bg-primary-700'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <RotateCcw className="w-4 h-4 text-gray-500" />
                          <span>Review Course</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current text-white/90" />
                          <span>{progressValue === 0 ? 'Start Learning' : 'Continue Learning'}</span>
                          <ArrowRight className="w-4 h-4 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                        </>
                      )}
                    </Link>

                    {/* Generate Certificate button (shown if completed, links to certificate generation) */}
                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => handleGenerateCertificate(courseId)}
                        disabled={isGeneratingThis}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-sm hover:shadow transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Award className="w-4 h-4 text-emerald-100" />
                        <span>
                          {isGeneratingThis ? 'Generating Certificate...' : 'Generate Certificate'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
