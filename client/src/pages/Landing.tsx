import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Video,
  CheckCircle,
  Award,
  BarChart2,
  Users,
  ArrowRight,
  Play,
  Star,
  Sparkles,
  TrendingUp,
  Clock,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

// Animated Counter component that increments when scrolled into view
function AnimatedCounter({ end, duration = 2000, suffix = '', prefix = '' }: { end: number; duration?: number; suffix?: string; prefix?: string }) {
  const [count, setCount] = useState(0);
  const elementRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const startTime = performance.now();

          const updateCount = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease-out cubic curve
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const currentVal = Math.floor(easeOut * end);

            setCount(currentVal);

            if (progress < 1) {
              requestAnimationFrame(updateCount);
            } else {
              setCount(end);
            }
          };

          requestAnimationFrame(updateCount);
        }
      },
      { threshold: 0.25 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => observer.disconnect();
  }, [end, duration]);

  return (
    <div ref={elementRef} className="tabular-nums font-bold">
      {prefix}
      {count.toLocaleString()}
      {suffix}
    </div>
  );
}

// Sample Popular Courses for Home Page Showcase
const POPULAR_COURSES = [
  {
    id: 'web-dev-bootcamp',
    title: 'Full-Stack Web Development Bootcamp (React, Node, PostgreSQL)',
    instructor: 'Alex Mercer',
    level: 'Beginner to Pro',
    category: 'Development',
    rating: 4.9,
    reviews: 1420,
    students: 3840,
    modules: 18,
    price: '$79.99',
    badge: 'Bestseller',
    gradient: 'from-primary-800 via-primary-700 to-primary-900',
  },
  {
    id: 'python-data-science',
    title: 'Python for Data Science, Machine Learning & Analytics',
    instructor: 'Dr. Sarah Lin',
    level: 'Intermediate',
    category: 'Data Science',
    rating: 4.8,
    reviews: 980,
    students: 2650,
    modules: 14,
    price: '$69.99',
    badge: 'Trending',
    gradient: 'from-primary-900 via-maroon-800 to-rose-950',
  },
  {
    id: 'cloud-devops',
    title: 'Modern DevOps Masterclass: Docker, Kubernetes & AWS CI/CD',
    instructor: 'David Vance',
    level: 'Advanced',
    category: 'Cloud & DevOps',
    rating: 4.9,
    reviews: 730,
    students: 1890,
    modules: 12,
    price: '$89.99',
    badge: 'Popular',
    gradient: 'from-primary-950 via-primary-800 to-maroon-700',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans selection:bg-primary-800 selection:text-white">
      {/* Navigation */}
      <nav className="bg-white/95 backdrop-blur-md border-b border-primary-100/60 sticky top-0 z-50 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 bg-primary-800 rounded-2xl flex items-center justify-center text-white shadow-md shadow-primary-900/20 group-hover:scale-105 transition-all duration-200">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold tracking-wider text-primary-950 font-cowtail">
                Nex<span className="text-primary-700">Learn</span>
              </span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-primary-800">
                LMS Platform
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <Link
              to="/courses"
              className="text-gray-700 hover:text-primary-800 font-semibold text-sm transition-colors py-2 px-3 rounded-lg hover:bg-primary-50/80"
            >
              Browse Courses
            </Link>
            <Link
              to="/login"
              className="text-primary-900 hover:text-primary-800 font-semibold text-sm transition-colors py-2 px-3 rounded-lg hover:bg-primary-50/80"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="btn-primary text-sm py-2.5 px-5 shadow-maroon-sm hover:shadow-maroon-md"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section — Maroon & White Palette */}
      <section className="relative bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 text-white py-24 sm:py-32 px-4 overflow-hidden">
        {/* Soft decorative glow circles */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary-700/25 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-rose-600/15 rounded-full blur-3xl pointer-events-none translate-y-1/2" />

        <div className="relative max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 mb-8 text-sm font-semibold border border-white/20 text-white shadow-lg">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Next-Generation Learning Experience</span>
          </div>

          <h1 className="text-5xl sm:text-7xl font-bold mb-6 tracking-tight leading-[1.1] font-cowtail">
            Master Any Skill with <br />
            <span className="text-white">
              NexLearn
            </span>
          </h1>

          <p className="text-lg sm:text-2xl text-primary-100/90 mb-10 max-w-3xl mx-auto font-normal leading-relaxed">
            A complete online school with high-definition video lessons, live WebRTC classes,
            interactive auto-graded quizzes, and verified certificates.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/courses"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-white text-primary-950 font-bold px-9 py-4 rounded-xl hover:bg-primary-50 transition-all duration-200 shadow-xl shadow-primary-950/40 hover:scale-105"
            >
              <Play className="w-5 h-5 fill-primary-900 text-primary-900" />
              <span>Browse 250+ Courses</span>
            </Link>
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary-800/80 hover:bg-primary-700 text-white font-bold px-9 py-4 rounded-xl border border-white/30 transition-all duration-200 shadow-lg hover:scale-105"
            >
              <span>Join Free Today</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>

          {/* Social Proof Badges */}
          <div className="mt-14 pt-10 border-t border-white/15 flex flex-wrap justify-center items-center gap-8 text-xs font-semibold text-primary-200">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
              <span>4.9 / 5 Rating from 10k+ Students</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Verified Course Certificates</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-rose-300" />
              <span>Live Interactive Sessions</span>
            </div>
          </div>
        </div>
      </section>

      {/* Animated Counter Stats Section — Triggers on Scroll */}
      <section className="bg-white py-16 px-4 border-b border-primary-100/60 shadow-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-extrabold uppercase tracking-widest text-primary-800 bg-primary-50 px-3.5 py-1.5 rounded-full border border-primary-200/60">
              Our Growing Community
            </span>
            <h2 className="text-3xl font-bold text-gray-900 mt-3 font-cowtail">
              Numbers that Speak for Themselves
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              {
                label: 'Active Students',
                value: 12500,
                suffix: '+',
                sub: 'Enrolled worldwide',
                icon: Users,
              },
              {
                label: 'Expert Courses',
                value: 280,
                suffix: '+',
                sub: 'In-demand skills',
                icon: BookOpen,
              },
              {
                label: 'Live Classes Hosted',
                value: 950,
                suffix: '+',
                sub: 'Interactive streams',
                icon: Video,
              },
              {
                label: 'Certificates Awarded',
                value: 8400,
                suffix: '+',
                sub: 'Career milestones',
                icon: Award,
              },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div
                  key={idx}
                  className="group relative p-6 rounded-2xl bg-white border border-gray-100 hover:border-primary-300 hover:shadow-xl hover:shadow-primary-950/10 transition-all duration-300 hover:-translate-y-2"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-800 flex items-center justify-center mb-4 group-hover:bg-primary-800 group-hover:text-white transition-colors duration-300">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="text-4xl sm:text-5xl font-black text-primary-900 mb-1 font-sans">
                    <AnimatedCounter end={stat.value} suffix={stat.suffix} />
                  </div>
                  <div className="font-bold text-gray-800 text-base">{stat.label}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{stat.sub}</div>

                  {/* Maroon top indicator on hover */}
                  <div className="absolute top-0 left-6 right-6 h-1 bg-primary-800 rounded-b opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Courses with Dynamic Hover Effects */}
      <section className="py-20 px-4 bg-primary-50/40">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-primary-800 bg-primary-100/70 px-3 py-1 rounded-md">
                Featured Programs
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-2 font-cowtail">
                Explore Popular Courses
              </h2>
              <p className="text-gray-600 mt-1">
                Hand-picked courses with top ratings, hands-on projects, and completion certificates.
              </p>
            </div>
            <Link
              to="/courses"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-primary-800 font-bold hover:text-primary-950 transition-colors"
            >
              <span>View All Courses</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {POPULAR_COURSES.map((course) => (
              <div
                key={course.id}
                className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-primary-400 shadow-sm hover:shadow-2xl hover:shadow-primary-950/20 transition-all duration-300 hover:-translate-y-2.5 flex flex-col"
              >
                {/* Course Banner with Hover Zoom */}
                <div
                  className={`relative h-48 bg-gradient-to-br ${course.gradient} p-6 flex flex-col justify-between overflow-hidden`}
                >
                  {/* Subtle decorative circle */}
                  <div className="absolute -right-10 -bottom-10 w-36 h-36 bg-white/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700" />

                  <div className="flex items-center justify-between z-10">
                    <span className="bg-white/20 backdrop-blur-md text-white font-bold text-xs px-2.5 py-1 rounded-full uppercase tracking-wider border border-white/20">
                      {course.badge}
                    </span>
                    <span className="bg-primary-950/70 text-primary-100 font-medium text-xs px-2.5 py-1 rounded-md">
                      {course.level}
                    </span>
                  </div>

                  <div className="z-10 flex items-center justify-between text-white/90">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                      <span>{course.rating}</span>
                      <span className="text-white/60">({course.reviews})</span>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-white group-hover:text-primary-900 group-hover:scale-110 transition-all duration-300 shadow-md">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-primary-700 uppercase tracking-wide">
                      {course.category}
                    </span>
                    <h3 className="font-bold text-gray-900 text-lg mt-1 mb-2 line-clamp-2 group-hover:text-primary-800 transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm text-gray-500 mb-4">Instructor: {course.instructor}</p>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-primary-700" />
                        {course.students.toLocaleString()} students
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-primary-700" />
                        {course.modules} Modules
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-primary-950 font-sans">
                        {course.price}
                      </span>
                      <Link
                        to="/courses"
                        className="inline-flex items-center gap-1.5 bg-primary-800 group-hover:bg-primary-900 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all duration-200 group-hover:scale-105 shadow-sm"
                      >
                        <span>Enroll Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Showcase Section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-primary-800 bg-primary-50 px-3 py-1 rounded-md">
              Platform Features
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-2 font-cowtail">
              Everything You Need to Succeed
            </h2>
            <p className="text-gray-500 text-base max-w-xl mx-auto mt-2">
              From recorded streaming lessons to real-time live classes, NexLearn provides modern tools for high-impact learning.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Video,
                title: 'High-Definition Video Lessons',
                desc: 'Optimized HLS video streaming delivers crystal-clear lessons on desktop and mobile.',
              },
              {
                icon: Users,
                title: 'Live Interactive Classes',
                desc: 'Peer-to-peer WebRTC video classrooms with real-time chat, screen sharing, and scheduling.',
              },
              {
                icon: CheckCircle,
                title: 'Auto-Graded Quizzes',
                desc: 'Assess your comprehension with instant results, score breakdown, and answer explanations.',
              },
              {
                icon: Award,
                title: 'Verifiable PDF Certificates',
                desc: 'Earn branded certificates on course completion with unique verification numbers.',
              },
              {
                icon: BarChart2,
                title: 'Deep Analytics & Progress',
                desc: 'Track lesson completion percentage, time spent learning, and quiz attempt history.',
              },
              {
                icon: ShieldCheck,
                title: 'Instructor Earnings Hub',
                desc: 'Instructors manage students, view revenue analytics, and receive 70% course payouts.',
              },
            ].map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={i}
                  className="group relative p-8 rounded-2xl bg-white border border-gray-100 hover:border-primary-400 hover:shadow-2xl hover:shadow-primary-950/10 transition-all duration-300 hover:-translate-y-2 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-14 h-14 rounded-2xl bg-primary-50 text-primary-800 flex items-center justify-center mb-5 group-hover:bg-primary-800 group-hover:text-white transition-all duration-300 shadow-sm group-hover:scale-110">
                      <Icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2 font-display group-hover:text-primary-800 transition-colors">
                      {f.title}
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-gray-100 flex items-center text-xs font-bold text-primary-800 group-hover:text-primary-950 gap-1">
                    <span>Learn more</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section — Rich Maroon & White Call to Action */}
      <section className="relative py-20 px-4 bg-gradient-to-tr from-primary-950 via-primary-900 to-primary-800 text-white text-center overflow-hidden">
        <div className="relative max-w-3xl mx-auto z-10">
          <span className="bg-white/10 text-white text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full border border-white/20">
            Start Your Journey
          </span>
          <h2 className="text-4xl sm:text-5xl font-bold mt-4 mb-4 font-cowtail">
            Ready to Accelerate Your Career?
          </h2>
          <p className="text-primary-100 mb-8 text-lg leading-relaxed">
            Join thousands of active learners already acquiring high-paying industry skills with NexLearn.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 bg-white text-primary-950 font-bold px-10 py-4 rounded-xl hover:bg-primary-50 transition-all duration-200 text-lg shadow-2xl hover:scale-105"
            >
              <span>Create Free Account</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 bg-transparent text-white font-bold px-10 py-4 rounded-xl border-2 border-white/40 hover:bg-white/10 transition-all duration-200 text-lg"
            >
              <span>Explore Catalog</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer — Maroon and White */}
      <footer className="bg-primary-950 text-primary-200 py-12 border-t border-primary-900/60 text-sm">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-800 rounded-lg flex items-center justify-center text-white">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="text-xl font-bold text-white font-cowtail">NexLearn</span>
            <span className="text-xs text-primary-300 ml-2">© 2026 NexLearn LMS. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-primary-200 font-semibold">
            <Link to="/courses" className="hover:text-white transition-colors">Courses</Link>
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-white transition-colors">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
