import { Link } from 'react-router-dom';
import {
  BookOpen, Video, CheckCircle, Award, BarChart2, Users,
  ArrowRight, Play, Star
} from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">NexLearn</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/courses" className="text-gray-600 hover:text-gray-900 font-medium">Courses</Link>
            <Link to="/login" className="text-gray-600 hover:text-gray-900 font-medium">Login</Link>
            <Link to="/register" className="btn-primary text-sm py-2">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white py-24 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-2 mb-6 text-sm font-medium">
            <Star className="w-4 h-4 text-yellow-300" />
            Trusted by 10,000+ learners worldwide
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold mb-6 leading-tight">
            Master New Skills with<br />
            <span className="text-yellow-300">NexLearn</span>
          </h1>
          <p className="text-xl text-primary-100 mb-10 max-w-2xl mx-auto">
            Your all-in-one platform for online courses, live classes, quizzes, and industry-recognized certificates. Learn from experts at your own pace.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/courses" className="inline-flex items-center gap-2 bg-white text-primary-700 font-semibold px-8 py-3.5 rounded-xl hover:bg-primary-50 transition-colors">
              <Play className="w-5 h-5" /> Browse Courses
            </Link>
            <Link to="/register" className="inline-flex items-center gap-2 bg-primary-500 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-primary-400 transition-colors border border-primary-400">
              Get Started Free <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {[
            { label: 'Students', value: '10,000+' },
            { label: 'Courses', value: '250+' },
            { label: 'Live Classes', value: '500+' },
            { label: 'Certificates Issued', value: '8,000+' },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-3xl font-bold text-primary-400 mb-1">{s.value}</div>
              <div className="text-gray-400 text-sm">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Everything You Need to Learn</h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">A complete learning ecosystem built for students and instructors alike.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Video, title: 'Video Lessons', desc: 'HD video content delivered via CloudFront CDN with adaptive streaming.', color: 'bg-blue-100 text-blue-600' },
              { icon: Users, title: 'Live Classes', desc: 'Real-time classes with WebRTC video, screen sharing, and live chat.', color: 'bg-purple-100 text-purple-600' },
              { icon: CheckCircle, title: 'Quizzes & Auto-Grading', desc: 'Assess your knowledge with instant feedback and detailed explanations.', color: 'bg-green-100 text-green-600' },
              { icon: Award, title: 'Certificates', desc: 'Earn beautiful PDF certificates on course completion, shareable anywhere.', color: 'bg-yellow-100 text-yellow-600' },
              { icon: BarChart2, title: 'Progress Tracking', desc: 'Detailed analytics on learning progress, time spent, and quiz scores.', color: 'bg-red-100 text-red-600' },
              { icon: BookOpen, title: 'Expert Instructors', desc: 'Learn from industry professionals with real-world experience.', color: 'bg-indigo-100 text-indigo-600' },
            ].map((f) => (
              <div key={f.title} className="card p-6">
                <div className={`w-12 h-12 rounded-xl ${f.color} flex items-center justify-center mb-4`}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-primary-600 text-white text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Start Learning Today</h2>
          <p className="text-primary-100 mb-8 text-lg">Join thousands of learners already advancing their careers with NexLearn.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-white text-primary-700 font-semibold px-10 py-4 rounded-xl hover:bg-primary-50 transition-colors text-lg">
            Create Free Account <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <p>© 2026 NexLearn. Built with ❤️ for learners everywhere.</p>
      </footer>
    </div>
  );
}
