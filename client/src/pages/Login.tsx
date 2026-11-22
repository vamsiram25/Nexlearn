import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  ArrowRight,
  Loader2,
  Shield,
  User as UserIcon,
  Zap,
  Info,
  Check,
  Copy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { User } from '../types';

interface DemoAccount {
  role: 'ADMIN' | 'INSTRUCTOR' | 'STUDENT';
  label: string;
  name: string;
  email: string;
  password: string;
  icon: React.ElementType;
  badgeBg: string;
  badgeText: string;
  cardBorder: string;
  buttonClass: string;
  tagColor: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'ADMIN',
    label: 'Admin',
    name: 'System Admin',
    email: 'admin@nexlearn.com',
    password: 'admin123',
    icon: Shield,
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-700',
    cardBorder: 'border-purple-200 hover:border-purple-300',
    buttonClass: 'bg-purple-600 hover:bg-purple-700 focus:ring-purple-400 text-white',
    tagColor: 'text-purple-600 bg-purple-50 border-purple-200',
  },
  {
    role: 'INSTRUCTOR',
    label: 'Instructor',
    name: 'John Instructor',
    email: 'john.instructor@nexlearn.com',
    password: 'instructor123',
    icon: GraduationCap,
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-700',
    cardBorder: 'border-blue-200 hover:border-blue-300',
    buttonClass: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-400 text-white',
    tagColor: 'text-blue-600 bg-blue-50 border-blue-200',
  },
  {
    role: 'STUDENT',
    label: 'Student',
    name: 'Alice Student',
    email: 'alice@student.com',
    password: 'student123',
    icon: UserIcon,
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-700',
    cardBorder: 'border-emerald-200 hover:border-emerald-300',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-400 text-white',
    tagColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  },
];

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeQuickRole, setActiveQuickRole] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuthStore();

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Load remembered email on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('nexlearn_remember_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const performLogin = async (loginEmail: string, loginPassword: string, roleLabel?: string) => {
    setIsLoading(true);
    try {
      const response = await authApi.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });

      // Handle both server wrapper structures: { data: { user, token } } and direct { user, token }
      const resPayload = response.data?.data || response.data;
      const user: User = resPayload.user;
      const token: string = resPayload.token;

      if (!user || !token) {
        throw new Error('Authentication succeeded but server returned invalid user payload.');
      }

      // Handle remember me preference
      if (rememberMe) {
        localStorage.setItem('nexlearn_remember_email', loginEmail.trim());
      } else {
        localStorage.removeItem('nexlearn_remember_email');
      }

      login(user, token);
      toast.success(
        roleLabel
          ? `Logged in as ${roleLabel}! Welcome back, ${user.name}.`
          : `Welcome back, ${user.name}!`
      );
      navigate('/dashboard');
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        'Unable to log in. Please check your credentials.';
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
      setActiveQuickRole(null);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email address.');
      return;
    }
    if (!password) {
      toast.error('Please enter your password.');
      return;
    }
    await performLogin(email, password);
  };

  const handleQuickLogin = async (demo: DemoAccount) => {
    setEmail(demo.email);
    setPassword(demo.password);
    setActiveQuickRole(demo.role);
    await performLogin(demo.email, demo.password, demo.label);
  };

  const handleCopyCredentials = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    toast.success(`Copied to clipboard: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50/60 to-indigo-100/70 overflow-hidden">
      {/* Decorative background light accents */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-200/30 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl pointer-events-none translate-y-1/2" />

      <div className="relative w-full max-w-lg">
        {/* Main Card */}
        <div className="bg-white/95 backdrop-blur-md shadow-2xl shadow-indigo-950/10 rounded-2xl border border-slate-200/80 p-8 sm:p-10 transition-all">
          {/* NexLearn Branding Header */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center justify-center group mb-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/30 group-hover:scale-105 transition-transform duration-200">
                <GraduationCap className="w-8 h-8" />
              </div>
            </Link>
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-2xl font-bold tracking-tight text-gray-900 font-sans">
                Nex<span className="text-primary-600">Learn</span>
              </span>
              <span className="px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-primary-700 bg-primary-100 rounded-md">
                LMS
              </span>
            </div>
            <h1 className="text-xl font-semibold text-gray-800 tracking-tight">
              Sign in to your account
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Welcome back! Please enter your details to continue.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleFormSubmit} className="space-y-5">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  disabled={isLoading}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-primary-600 hover:text-primary-700 hover:underline transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={isLoading}
                  className="w-full pl-10 pr-11 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between">
              <label className="flex items-center cursor-pointer select-none">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded cursor-pointer transition-colors"
                />
                <span className="ml-2 text-sm text-gray-600">Remember me</span>
              </label>
            </div>

            {/* Login Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-white font-medium text-sm bg-primary-600 hover:bg-primary-700 active:bg-primary-800 shadow-md shadow-primary-500/25 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading && activeQuickRole === null ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Login for Demo Roles Header */}
          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider font-semibold">
              <span className="bg-white px-3 text-gray-500 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                Demo Accounts & Quick Login
              </span>
            </div>
          </div>

          {/* Quick Login Buttons Pill Bar */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {DEMO_ACCOUNTS.map((demo) => {
              const isCurrentRoleLoading = isLoading && activeQuickRole === demo.role;
              const RoleIcon = demo.icon;
              return (
                <button
                  key={demo.role}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleQuickLogin(demo)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold border shadow-sm transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed ${demo.buttonClass}`}
                  title={`1-Click login as ${demo.label}`}
                >
                  {isCurrentRoleLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RoleIcon className="w-3.5 h-3.5" />
                  )}
                  <span>{demo.label}</span>
                </button>
              );
            })}
          </div>

          {/* Demo Credentials Info Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-medium text-gray-600 pb-2 border-b border-slate-200">
              <span className="flex items-center gap-1.5 font-semibold text-gray-700">
                <Info className="w-4 h-4 text-primary-500" />
                Test Credentials
              </span>
              <span className="text-[11px] text-gray-400">Click to fill & sign in</span>
            </div>

            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((demo) => {
                const RoleIcon = demo.icon;
                const isSelectedRole = email === demo.email;
                return (
                  <div
                    key={demo.role}
                    className={`group relative rounded-lg border p-2.5 transition-all text-xs bg-white ${
                      isSelectedRole
                        ? 'border-primary-400 ring-1 ring-primary-300 shadow-sm'
                        : demo.cardBorder
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${demo.badgeBg} ${demo.badgeText}`}
                        >
                          <RoleIcon className="w-3 h-3" />
                          {demo.label}
                        </span>
                        <span className="text-gray-500 text-[11px] font-medium hidden sm:inline">
                          ({demo.name})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(demo)}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 hover:text-primary-700 group-hover:underline focus:outline-none"
                      >
                        Quick Login
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-gray-600 font-mono text-[11px] pt-1">
                      <div
                        onClick={() => handleCopyCredentials(demo.email, `${demo.role}-email`)}
                        className="flex items-center justify-between bg-slate-50 hover:bg-slate-100 rounded px-2 py-1 cursor-pointer transition-colors"
                        title="Click to copy email"
                      >
                        <span className="truncate mr-1 text-gray-700">{demo.email}</span>
                        {copiedField === `${demo.role}-email` ? (
                          <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-gray-400 group-hover:text-gray-600 flex-shrink-0" />
                        )}
                      </div>

                      <div
                        onClick={() => handleCopyCredentials(demo.password, `${demo.role}-pass`)}
                        className="flex items-center justify-between bg-slate-50 hover:bg-slate-100 rounded px-2 py-1 cursor-pointer transition-colors"
                        title="Click to copy password"
                      >
                        <span className="text-gray-700">{demo.password}</span>
                        {copiedField === `${demo.role}-pass` ? (
                          <Check className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-gray-400 group-hover:text-gray-600 flex-shrink-0" />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Register Link */}
          <div className="mt-8 text-center text-sm text-gray-600">
            <span>Don't have an account? </span>
            <Link
              to="/register"
              className="font-semibold text-primary-600 hover:text-primary-700 hover:underline transition-colors"
            >
              Create an account
            </Link>
          </div>
        </div>

        {/* Footer Subtext */}
        <p className="mt-6 text-center text-xs text-gray-400">
          NexLearn LMS &bull; Empowering learners, instructors, and administrators worldwide
        </p>
      </div>
    </div>
  );
};

export default Login;
