import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  User as UserIcon,
  Mail,
  Shield,
  Calendar,
  BookOpen,
  GraduationCap,
  Award,
  Save,
  RotateCcw,
  Lock,
  Loader2,
  AlertCircle,
  FileText,
  CheckCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { authApi } from '../services/api';
import { User } from '../types';

export default function Profile() {
  const queryClient = useQueryClient();
  const { user: authUser, updateUser } = useAuthStore();

  // Fetch fresh profile data using useQuery
  const {
    data: profileData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<User>({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await authApi.getMe();
      return response.data?.data || response.data;
    },
    initialData: authUser || undefined,
  });

  // Current active user object (fetched data or auth store fallback)
  const currentUser = profileData || authUser;

  // Form states
  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');

  // Synchronize form fields when profile data updates
  useEffect(() => {
    if (profileData) {
      setName(profileData.name || '');
      setBio(profileData.bio || '');
    } else if (authUser) {
      setName(authUser.name || '');
      setBio(authUser.bio || '');
    }
  }, [profileData, authUser]);

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: async (payload: { name: string; bio: string }) => {
      const response = await authApi.updateProfile(payload);
      return (response.data?.data || response.data) as User;
    },
    onSuccess: (updatedUser) => {
      // Update global auth store
      updateUser(updatedUser);

      // Update TanStack query cache
      queryClient.setQueryData(['profile'], (oldData: User | undefined) => {
        return oldData ? { ...oldData, ...updatedUser } : updatedUser;
      });

      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Profile updated successfully!');
    },
    onError: (err: any) => {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Failed to update profile. Please try again.';
      toast.error(message);
    },
  });

  // Form submission handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Full Name cannot be empty');
      return;
    }

    updateMutation.mutate({
      name: name.trim(),
      bio: bio.trim(),
    });
  };

  // Reset form values to original
  const handleReset = () => {
    setName(currentUser?.name || '');
    setBio(currentUser?.bio || '');
  };

  // Derive initials from user name
  const getInitials = (userName?: string): string => {
    if (!userName || !userName.trim()) return 'NL';
    const parts = userName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return userName.trim().slice(0, 2).toUpperCase();
  };

  // Format member-since date
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'Not available';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
    } catch {
      return dateString;
    }
  };

  // Render role-specific badge styling and labels
  const renderRoleBadge = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200 shadow-sm">
            <Shield className="w-3.5 h-3.5" />
            Administrator
          </span>
        );
      case 'INSTRUCTOR':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200 shadow-sm">
            <GraduationCap className="w-3.5 h-3.5" />
            Instructor
          </span>
        );
      case 'STUDENT':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200 shadow-sm">
            <BookOpen className="w-3.5 h-3.5" />
            Student
          </span>
        );
    }
  };

  // Role descriptive text
  const getRoleDescription = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Full administrative access to manage platform users, courses, analytics, and settings.';
      case 'INSTRUCTOR':
        return 'Authorized educator with permissions to create courses, publish lessons, host live sessions, and view earnings.';
      case 'STUDENT':
      default:
        return 'Standard learner access to enroll in courses, take interactive quizzes, attend live classes, and earn certificates.';
    }
  };

  const isFormDirty =
    (name.trim() !== (currentUser?.name || '').trim()) ||
    (bio.trim() !== (currentUser?.bio || '').trim());

  // Loading skeleton if initial data isn't available yet
  if (isLoading && !currentUser) {
    return (
      <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-40 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center space-x-6">
            <div className="w-20 h-20 bg-gray-200 rounded-full" />
            <div className="space-y-3 flex-1">
              <div className="h-6 bg-gray-200 rounded w-1/4" />
              <div className="h-4 bg-gray-200 rounded w-1/3" />
            </div>
          </div>
          <div className="h-96 bg-white rounded-2xl border border-gray-100 shadow-sm p-8" />
        </div>
      </div>
    );
  }

  // Error state
  if (isError && !currentUser) {
    return (
      <div className="min-h-screen bg-gray-50/50 py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-red-100 p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Unable to load profile</h2>
          <p className="text-sm text-gray-500">
            {error instanceof Error ? error.message : 'An error occurred while fetching your account details.'}
          </p>
          <button
            onClick={() => refetch()}
            className="btn-primary inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Page Title & Breadcrumb header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200/80 pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Account Settings
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your personal information, LMS credentials, and profile preferences.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Profile Active
          </div>
        </div>

        {/* 1. PROFILE HEADER CARD */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-gray-200 shadow-sm transition-all hover:shadow-md">
          {/* Decorative colored top accent banner */}
          <div className="h-28 bg-gradient-to-r from-primary-600 via-primary-500 to-indigo-600 w-full relative">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          </div>

          <div className="px-6 pb-6 pt-0 sm:px-8 sm:pb-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between -mt-14 sm:-mt-12 gap-5 text-center sm:text-left">
              {/* Avatar Placeholder / Avatar Image */}
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative group">
                  {currentUser?.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name || 'User Avatar'}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover ring-4 ring-white shadow-lg bg-white"
                    />
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-primary-600 to-indigo-700 text-white font-bold text-3xl sm:text-4xl flex items-center justify-center ring-4 ring-white shadow-lg tracking-wider select-none">
                      {getInitials(currentUser?.name)}
                    </div>
                  )}
                  <div className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full shadow-sm" title="Online" />
                </div>

                <div className="space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <h2 className="text-2xl font-bold text-gray-900">
                      {currentUser?.name || 'Unnamed User'}
                    </h2>
                    <div>{renderRoleBadge(currentUser?.role)}</div>
                  </div>
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-sm text-gray-500">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span>{currentUser?.email || 'No email registered'}</span>
                  </div>
                </div>
              </div>

              {/* LMS Quick Stats (if present on user object) */}
              {currentUser?._count && (
                <div className="flex items-center gap-3 pt-2 sm:pt-0">
                  {currentUser._count.enrollments !== undefined && (
                    <div className="px-3.5 py-2 bg-gray-50 border border-gray-100 rounded-xl text-center">
                      <div className="flex items-center justify-center gap-1 text-primary-600 font-bold text-base">
                        <BookOpen className="w-4 h-4" />
                        {currentUser._count.enrollments}
                      </div>
                      <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                        Enrolled
                      </span>
                    </div>
                  )}
                  {currentUser._count.courses !== undefined && currentUser.role !== 'STUDENT' && (
                    <div className="px-3.5 py-2 bg-gray-50 border border-gray-100 rounded-xl text-center">
                      <div className="flex items-center justify-center gap-1 text-purple-600 font-bold text-base">
                        <GraduationCap className="w-4 h-4" />
                        {currentUser._count.courses}
                      </div>
                      <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                        Courses
                      </span>
                    </div>
                  )}
                  {currentUser._count.certificates !== undefined && (
                    <div className="px-3.5 py-2 bg-gray-50 border border-gray-100 rounded-xl text-center">
                      <div className="flex items-center justify-center gap-1 text-amber-600 font-bold text-base">
                        <Award className="w-4 h-4" />
                        {currentUser._count.certificates}
                      </div>
                      <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                        Certificates
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Current Bio Quote preview if already set */}
            {currentUser?.bio && (
              <div className="mt-5 pt-4 border-t border-gray-100 text-sm text-gray-600 italic flex items-start gap-2 bg-gray-50/70 p-3.5 rounded-xl border">
                <Sparkles className="w-4 h-4 text-primary-500 mt-0.5 flex-shrink-0" />
                <span>&ldquo;{currentUser.bio}&rdquo;</span>
              </div>
            )}
          </div>
        </div>

        {/* 2-COLUMN MAIN CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 2. EDIT FORM (Left 2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
              <div className="flex items-center justify-between pb-5 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Profile Information
                    </h3>
                    <p className="text-xs text-gray-500">
                      Update your public display name and instructor/learner bio.
                    </p>
                  </div>
                </div>
                {isFormDirty && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                    Unsaved changes
                  </span>
                )}
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                {/* Full Name input */}
                <div>
                  <label
                    htmlFor="fullName"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative rounded-lg shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      disabled={updateMutation.isPending}
                      className="input-field pl-10 text-sm font-medium"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-gray-500">
                    This will be printed on your course certificates and visible across class interactions.
                  </p>
                </div>

                {/* Bio textarea */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="bio"
                      className="block text-sm font-semibold text-gray-700"
                    >
                      Bio
                    </label>
                    <span className="text-xs text-gray-400">
                      {bio.length}/500 characters
                    </span>
                  </div>
                  <div className="relative rounded-lg shadow-sm">
                    <textarea
                      id="bio"
                      rows={5}
                      maxLength={500}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Write a brief introduction about your background, career goals, or teaching experience..."
                      disabled={updateMutation.isPending}
                      className="input-field resize-none text-sm leading-relaxed"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-gray-500 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-gray-400" />
                    Brief description for your public profile card and instructor bio.
                  </p>
                </div>

                {/* Actions / Save Button */}
                <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-end gap-3">
                  {isFormDirty && (
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={updateMutation.isPending}
                      className="btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Discard Changes
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={updateMutation.isPending || !name.trim()}
                    className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm shadow-sm"
                  >
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving Changes...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* 3. ACCOUNT INFO SECTION (Right 1 col) */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-7 space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Account Overview
                  </h3>
                  <p className="text-xs text-gray-500">
                    System credentials and role details
                  </p>
                </div>
              </div>

              {/* Item 1: Email (Readonly) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Email Address
                  </label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400">
                    <Lock className="w-3 h-3" />
                    Read-only
                  </span>
                </div>
                <div className="relative rounded-lg">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    readOnly
                    value={currentUser?.email || ''}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 bg-gray-50/80 text-gray-600 font-medium cursor-not-allowed select-all focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-gray-400 leading-normal">
                  Your primary email address is used for authentication and notifications. Contact support to modify.
                </p>
              </div>

              {/* Item 2: Role */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Account Role
                  </label>
                  <div>{renderRoleBadge(currentUser?.role)}</div>
                </div>
                <div className="p-3 bg-gray-50/90 rounded-xl border border-gray-100 text-xs text-gray-600 space-y-1">
                  <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                    {currentUser?.role === 'ADMIN'
                      ? 'Administrator Privileges'
                      : currentUser?.role === 'INSTRUCTOR'
                      ? 'Instructor Privileges'
                      : 'Student Privileges'}
                  </div>
                  <p className="leading-relaxed">
                    {getRoleDescription(currentUser?.role)}
                  </p>
                </div>
              </div>

              {/* Item 3: Member Since */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600">
                  Member Since
                </label>
                <div className="flex items-center gap-3 p-3 bg-gray-50/90 rounded-xl border border-gray-100">
                  <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-500 shadow-2xs">
                    <Calendar className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">
                      {formatDate(currentUser?.createdAt)}
                    </p>
                    <p className="text-[11px] text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Verified platform member
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Help Card */}
            <div className="bg-gradient-to-br from-indigo-50/60 to-primary-50/60 rounded-2xl border border-primary-100/60 p-5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                    Need Help or Changes?
                  </h4>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Need to upgrade to an Instructor account or reset your security credentials? Reach out to support@nexlearn.edu.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
