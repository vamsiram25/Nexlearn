import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { authApi } from '../services/api';
import toast from 'react-hot-toast';
import {
  GraduationCap,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Check,
  X,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  Loader2,
} from 'lucide-react';

interface PasswordCriteria {
  label: string;
  met: boolean;
}

export default function Register() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    role: 'STUDENT' as 'STUDENT' | 'INSTRUCTOR',
  });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Password strength calculation
  const getPasswordCriteria = (pw: string): PasswordCriteria[] => [
    { label: 'At least 8 characters', met: pw.length >= 8 },
    { label: 'Uppercase & lowercase letters', met: /[a-z]/.test(pw) && /[A-Z]/.test(pw) },
    { label: 'At least one number', met: /\d/.test(pw) },
    { label: 'Special character (!@#$%^&*)', met: /[^A-Za-z0-9]/.test(pw) },
  ];

  const criteria = getPasswordCriteria(form.password);
  const passedCount = criteria.filter((c) => c.met).length;

  const getStrengthInfo = () => {
    if (!form.password) return { label: '', color: 'bg-gray-200', text: 'text-gray-400', width: 'w-0' };
    if (passedCount <= 1) return { label: 'Weak', color: 'bg-rose-500', text: 'text-rose-600', width: 'w-1/4' };
    if (passedCount === 2) return { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600', width: 'w-2/4' };
    if (passedCount === 3) return { label: 'Good', color: 'bg-blue-500', text: 'text-blue-600', width: 'w-3/4' };
    return { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600', width: 'w-full' };
  };

  const strength = getStrengthInfo();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (!form.email.trim()) {
      toast.error('Please enter your email address');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });

      const resPayload = res.data?.data || res.data;
      login(resPayload.user, resPayload.token);
      toast.success('Welcome to NexLearn! Your account is created.');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50/60 to-indigo-100/70 overflow-hidden font-sans">
      {/* Background accents */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary-200/30 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl pointer-events-none translate-y-1/2" />

      <div className="relative w-full max-w-lg">
        <div className="bg-white/95 backdrop-blur-md shadow-2xl shadow-indigo-950/10 rounded-2xl border border-slate-200/80 p-8 sm:p-10 transition-all">
          {/* Header */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center justify-center group mb-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/30 group-hover:scale-105 transition-transform duration-200">
                <GraduationCap className="w-8 h-8" />
              </div>
            </Link>
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-3xl font-bold tracking-wider text-gray-900 font-cowtail">
                Nex<span className="text-primary-600">Learn</span>
              </span>
              <span className="px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-primary-700 bg-primary-100 rounded-md">
                LMS
              </span>
            </div>
            <h1 className="text-xl font-bold text-gray-900 font-display tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Join thousands of students and instructors worldwide
            </p>
          </div>

          {/* Role selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setForm({ ...form, role: 'STUDENT' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border-2 text-sm font-semibold transition-all duration-150 ${
                form.role === 'STUDENT'
                  ? 'border-primary-500 bg-primary-50/80 text-primary-700 shadow-sm'
                  : 'border-slate-200 text-gray-600 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>🎓</span>
              <span>I'm a Student</span>
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, role: 'INSTRUCTOR' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border-2 text-sm font-semibold transition-all duration-150 ${
                form.role === 'INSTRUCTOR'
                  ? 'border-primary-500 bg-primary-50/80 text-primary-700 shadow-sm'
                  : 'border-slate-200 text-gray-600 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>👨‍🏫</span>
              <span>I'm an Instructor</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Full Name
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <UserIcon className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="enter your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={loading}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors text-sm disabled:bg-gray-50"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  type="email"
                  required
                  placeholder="enter your email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  disabled={loading}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors text-sm disabled:bg-gray-50"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  disabled={loading}
                  className="w-full pl-10 pr-11 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors text-sm disabled:bg-gray-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  disabled={loading}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {/* Password Strength Meter */}
              {form.password && (
                <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 transition-all">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                      {passedCount >= 3 ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      Password Strength:
                    </span>
                    <span className={`text-xs font-bold ${strength.text}`}>
                      {strength.label}
                    </span>
                  </div>

                  {/* 4-segment visual bar */}
                  <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                    {[1, 2, 3, 4].map((step) => {
                      const isActive = passedCount >= step;
                      return (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            isActive ? strength.color : 'bg-gray-200'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Criteria Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                    {criteria.map((item, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-1.5 transition-colors ${
                          item.met ? 'text-emerald-700 font-medium' : 'text-gray-400'
                        }`}
                      >
                        {item.met ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <X className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />
                        )}
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Confirm Password
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  placeholder="Repeat your password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  disabled={loading}
                  className={`w-full pl-10 pr-11 py-2.5 rounded-lg border text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors text-sm disabled:bg-gray-50 ${
                    form.confirm && form.password !== form.confirm
                      ? 'border-rose-300 focus:ring-rose-400 focus:border-rose-400'
                      : 'border-gray-300 focus:ring-primary-500 focus:border-primary-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  disabled={loading}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {form.confirm && form.password !== form.confirm && (
                <p className="mt-1 text-xs text-rose-600 font-medium">Passwords do not match</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl text-white font-semibold text-sm bg-primary-600 hover:bg-primary-700 active:bg-primary-800 shadow-md shadow-primary-500/25 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Creating your account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Sign In Link */}
          <div className="mt-8 text-center text-sm text-gray-600">
            <span>Already have an account? </span>
            <Link
              to="/login"
              className="font-semibold text-primary-600 hover:text-primary-700 hover:underline transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          NexLearn LMS &bull; Empowering learners, instructors, and administrators worldwide
        </p>
      </div>
    </div>
  );
}
