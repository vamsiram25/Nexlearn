import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  GraduationCap,
  BookOpen,
  Video,
  Award,
  PlusCircle,
  BarChart3,
  Users,
  Shield,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  Layers,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { User } from '../types';
import api from '../services/api';

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export default function Layout({ children }: LayoutProps) {
  const { user, isAuthenticated, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
  }, [location.pathname]);

  // Handle outside click for user dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest('#mobile-toggle-btn')
      ) {
        setIsMobileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/dashboard';
    switch (user.role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'INSTRUCTOR':
        return '/instructor/dashboard';
      case 'STUDENT':
      default:
        return '/dashboard';
    }
  };

  const isActive = (path: string) => {
    if (
      path === '/' ||
      path === '/dashboard' ||
      path === '/instructor/dashboard' ||
      path === '/admin/dashboard'
    ) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Base public links for all visitors
  const commonLinks: NavItem[] = [
    { label: 'Courses', path: '/courses', icon: BookOpen },
    { label: 'Live Classes', path: '/live-classes', icon: Video },
  ];

  // Role-specific navigation links
  const getRoleNavLinks = (): NavItem[] => {
    if (!isAuthenticated || !user) return [];

    switch (user.role) {
      case 'STUDENT':
        return [
          { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
          { label: 'My Courses', path: '/my-enrollments', icon: Layers },
          { label: 'Certificates', path: '/certificates', icon: Award },
        ];

      case 'INSTRUCTOR':
        return [
          { label: 'Dashboard', path: '/instructor/dashboard', icon: LayoutDashboard },
          { label: 'My Courses', path: '/instructor/dashboard', icon: Layers },
          { label: 'Create Course', path: '/instructor/courses/create', icon: PlusCircle },
          { label: 'Revenue', path: '/instructor/dashboard', icon: BarChart3 },
        ];

      case 'ADMIN':
        return [
          { label: 'Admin Dashboard', path: '/admin/dashboard', icon: Shield },
          { label: 'Users', path: '/admin/dashboard', icon: Users },
          { label: 'Instructor Hub', path: '/instructor/dashboard', icon: LayoutDashboard },
          { label: 'Create Course', path: '/instructor/courses/create', icon: PlusCircle },
          { label: 'Revenue', path: '/instructor/dashboard', icon: BarChart3 },
        ];

      default:
        return [];
    }
  };

  const roleLinks = getRoleNavLinks();

  const getRoleBadge = (role?: User['role']) => {
    switch (role) {
      case 'ADMIN':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            ADMIN
          </span>
        );
      case 'INSTRUCTOR':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            INSTRUCTOR
          </span>
        );
      case 'STUDENT':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            STUDENT
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans selection:bg-primary-100 selection:text-primary-700">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <div className="flex items-center gap-8">
              <Link
                to={isAuthenticated ? getDashboardPath() : '/'}
                className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg p-1 -m-1"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 via-primary-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-primary-500/25 group-hover:scale-105 transition-transform duration-200">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5 leading-none">
                    <span className="font-bold text-2xl tracking-wider text-gray-900 font-cowtail">
                      Nex<span className="text-primary-600">Learn</span>
                    </span>
                    <span className="bg-primary-50 text-primary-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-primary-100 uppercase tracking-wide">
                      LMS
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-gray-600 hidden sm:block tracking-wide">
                    Next-Gen Learning Platform
                  </span>
                </div>
              </Link>

              {/* Desktop Nav Links */}
              <nav className="hidden lg:flex items-center gap-1">
                {/* Public links: Courses & Live Classes */}
                {commonLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.label}
                      to={item.path}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-primary-50 text-primary-700 font-semibold'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/80'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          active ? 'text-primary-600' : 'text-gray-600 group-hover:text-gray-900'
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                {/* Divider between common and role-based links */}
                {roleLinks.length > 0 && (
                  <div className="h-4 w-px bg-gray-200 mx-2" aria-hidden="true" />
                )}

                {/* Role-specific links */}
                {roleLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.label}
                      to={item.path}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-primary-50 text-primary-700 font-semibold'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/80'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          active ? 'text-primary-600' : 'text-gray-600 group-hover:text-gray-900'
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Right actions: User menu or Login/Register */}
            <div className="hidden sm:flex items-center gap-3">
              {isAuthenticated && user ? (
                <div className="flex items-center gap-3">
                  {/* Quick Action Button for Instructors / Admins */}
                  {(user.role === 'INSTRUCTOR' || user.role === 'ADMIN') && (
                    <Link
                      to="/instructor/courses/create"
                      className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg border border-primary-200 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4 text-primary-600" />
                      <span>Create Course</span>
                    </Link>
                  )}

                  {/* User dropdown container */}
                  <div className="relative" ref={userMenuRef}>
                    <button
                      type="button"
                      onClick={() => setIsUserMenuOpen((prev) => !prev)}
                      aria-expanded={isUserMenuOpen}
                      aria-haspopup="true"
                      className="flex items-center gap-2.5 p-1.5 pr-3 rounded-full hover:bg-gray-100 border border-transparent hover:border-gray-200 transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                    >
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-500/20"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary-600 to-indigo-600 text-white font-semibold text-xs flex items-center justify-center shadow-sm">
                          {getInitials(user.name)}
                        </div>
                      )}
                      <div className="text-left hidden md:block">
                        <div className="text-sm font-semibold text-gray-800 leading-tight">
                          {user.name}
                        </div>
                        <div className="text-[11px] text-gray-600 font-medium capitalize">
                          {user.role.toLowerCase()}
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-600 transition-transform duration-200 ${
                          isUserMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {/* Dropdown Menu */}
                    {isUserMenuOpen && (
                      <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white shadow-xl border border-gray-100 py-2 ring-1 ring-black/5 animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                        {/* Header details */}
                        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {user.name}
                          </p>
                          <p className="text-xs text-gray-600 truncate mt-0.5">
                            {user.email}
                          </p>
                          <div className="mt-2">{getRoleBadge(user.role)}</div>
                        </div>

                        {/* Menu Links */}
                        <div className="py-1">
                          <Link
                            to="/profile"
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary-600 transition-colors"
                          >
                            <UserIcon className="w-4 h-4 text-gray-600" />
                            <span>My Profile</span>
                          </Link>

                          <Link
                            to={getDashboardPath()}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary-600 transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 text-gray-600" />
                            <span>Dashboard</span>
                          </Link>

                          {user.role === 'STUDENT' && (
                            <>
                              <Link
                                to="/my-enrollments"
                                className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary-600 transition-colors"
                              >
                                <Layers className="w-4 h-4 text-gray-600" />
                                <span>My Courses</span>
                              </Link>
                              <Link
                                to="/certificates"
                                className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary-600 transition-colors"
                              >
                                <Award className="w-4 h-4 text-gray-600" />
                                <span>Certificates</span>
                              </Link>
                            </>
                          )}

                          {(user.role === 'INSTRUCTOR' || user.role === 'ADMIN') && (
                            <Link
                              to="/instructor/courses/create"
                              className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary-600 transition-colors"
                            >
                              <PlusCircle className="w-4 h-4 text-gray-600" />
                              <span>Create New Course</span>
                            </Link>
                          )}
                        </div>

                        {/* Logout section */}
                        <div className="border-t border-gray-100 pt-1 mt-1">
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors font-medium text-left"
                          >
                            <LogOut className="w-4 h-4 text-red-500" />
                            <span>Sign out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-semibold text-gray-700 hover:text-gray-900 transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 shadow-sm hover:shadow transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                id="mobile-toggle-btn"
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                aria-label="Toggle navigation menu"
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer / Dropdown */}
        {isMobileMenuOpen && (
          <div
            ref={mobileMenuRef}
            className="lg:hidden border-b border-gray-200 bg-white shadow-lg animate-in slide-in-from-top-4 duration-200"
          >
            <div className="px-4 pt-3 pb-6 space-y-4 max-h-[calc(100vh-4rem)] overflow-y-auto">
              {/* Authenticated User Status in Mobile */}
              {isAuthenticated && user && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-primary-500/20"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary-600 to-indigo-600 text-white font-semibold text-sm flex items-center justify-center shadow-sm">
                      {getInitials(user.name)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-gray-600 truncate">{user.email}</p>
                  </div>
                  {getRoleBadge(user.role)}
                </div>
              )}

              {/* Public Links */}
              <div>
                <p className="px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">
                  Explore
                </p>
                <div className="space-y-1">
                  {commonLinks.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <Link
                        key={item.label}
                        to={item.path}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                          active
                            ? 'bg-primary-50 text-primary-700 font-semibold'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 ${
                            active ? 'text-primary-600' : 'text-gray-600'
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Role-Specific Navigation */}
              {roleLinks.length > 0 && (
                <div>
                  <p className="px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">
                    {user?.role === 'ADMIN'
                      ? 'Administration'
                      : user?.role === 'INSTRUCTOR'
                      ? 'Instructor Workspace'
                      : 'My Learning'}
                  </p>
                  <div className="space-y-1">
                    {roleLinks.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.path);
                      return (
                        <Link
                          key={item.label}
                          to={item.path}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                            active
                              ? 'bg-primary-50 text-primary-700 font-semibold'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 ${
                              active ? 'text-primary-600' : 'text-gray-600'
                            }`}
                          />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* User Account / Auth Actions */}
              <div className="pt-2 border-t border-gray-100">
                {isAuthenticated && user ? (
                  <div className="space-y-1">
                    <Link
                      to="/profile"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <UserIcon className="w-5 h-5 text-gray-600" />
                      <span>My Profile</span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
                    >
                      <LogOut className="w-5 h-5 text-red-500" />
                      <span>Sign out</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 pt-2">
                    <Link
                      to="/login"
                      className="w-full text-center px-4 py-2.5 rounded-lg border border-gray-300 font-medium text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      Log In
                    </Link>
                    <Link
                      to="/register"
                      className="w-full text-center px-4 py-2.5 rounded-lg font-medium text-sm text-white bg-primary-600 hover:bg-primary-700 shadow-sm transition-colors"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Modern Footer */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand column */}
            <div className="md:col-span-1 space-y-4">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary-600 to-indigo-600 flex items-center justify-center text-white shadow-sm">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <span className="font-bold text-lg tracking-tight text-gray-900">
                  Nex<span className="text-primary-600">Learn</span>
                </span>
              </Link>
              <p className="text-sm text-gray-600 leading-relaxed">
                Empowering learners and educators worldwide with interactive learning,
                real-time live classes, and verified certificates.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-4">
                Explore
              </h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>
                  <Link to="/courses" className="hover:text-primary-600 transition-colors">
                    All Courses
                  </Link>
                </li>
                <li>
                  <Link to="/live-classes" className="hover:text-primary-600 transition-colors">
                    Live Classes
                  </Link>
                </li>
                <li>
                  <Link to="/certificates" className="hover:text-primary-600 transition-colors">
                    Certificates
                  </Link>
                </li>
                <li>
                  <Link to="/courses?category=technology" className="hover:text-primary-600 transition-colors">
                    Tech & Coding
                  </Link>
                </li>
              </ul>
            </div>

            {/* Instructors & Resources */}
            <div>
              <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-4">
                Teach & Grow
              </h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>
                  <Link to="/register" className="hover:text-primary-600 transition-colors">
                    Become an Instructor
                  </Link>
                </li>
                <li>
                  <Link to="/instructor/dashboard" className="hover:text-primary-600 transition-colors">
                    Instructor Portal
                  </Link>
                </li>
                <li>
                  <Link to="/instructor/courses/create" className="hover:text-primary-600 transition-colors">
                    Course Creation
                  </Link>
                </li>
                <li>
                  <Link to="/courses" className="hover:text-primary-600 transition-colors">
                    Learning Paths
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal & Help */}
            <div>
              <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-4">
                Support & Legal
              </h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>
                  <a href="#help" className="hover:text-primary-600 transition-colors">
                    Help Center
                  </a>
                </li>
                <li>
                  <a href="#privacy" className="hover:text-primary-600 transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#terms" className="hover:text-primary-600 transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-primary-600 transition-colors">
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-600">
            <p>
              &copy; {new Date().getFullYear()} NexLearn LMS. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <span className="inline-flex items-center gap-1.5 text-gray-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                All systems operational
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
