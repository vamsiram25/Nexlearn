import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { liveClassesApi, coursesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { LiveClass } from '../types';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Video, Plus, Clock, Calendar, Users, Radio, ChevronRight } from 'lucide-react';

const statusColors: Record<string, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-700',
  LIVE: 'bg-green-100 text-green-700',
  ENDED: 'bg-gray-100 text-gray-500',
};

export default function LiveClassList() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<'SCHEDULED' | 'LIVE' | 'ENDED'>('SCHEDULED');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', courseId: '', scheduledAt: '', duration: '60' });

  const { data, refetch } = useQuery({
    queryKey: ['live-classes', tab],
    queryFn: () => liveClassesApi.getAll({ status: tab }),
  });

  const { data: coursesData } = useQuery({
    queryKey: ['instructor-courses'],
    queryFn: () => coursesApi.getInstructorCourses(),
    enabled: user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN',
  });

  const createMutation = useMutation({
    mutationFn: () => liveClassesApi.create({
      ...form,
      duration: parseInt(form.duration),
    }),
    onSuccess: () => {
      toast.success('Live class scheduled!');
      setShowModal(false);
      setForm({ title: '', description: '', courseId: '', scheduledAt: '', duration: '60' });
      refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to schedule'),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      liveClassesApi.updateStatus(id, status),
    onSuccess: () => { toast.success('Status updated'); refetch(); },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to update'),
  });

  const classes: LiveClass[] = data?.data?.data ?? [];
  const instructorCourses = coursesData?.data?.data ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Live Classes</h1>
          <p className="text-gray-500 mt-1">Join real-time learning sessions with instructors</p>
        </div>
        {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Schedule Class
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit mb-6">
        {(['SCHEDULED', 'LIVE', 'ENDED'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'LIVE' ? '🔴 Live Now' : t === 'SCHEDULED' ? '📅 Upcoming' : '⏹ Past'}
          </button>
        ))}
      </div>

      {classes.length === 0 ? (
        <div className="card p-16 text-center">
          <Video className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No {tab.toLowerCase()} live classes</h3>
          <p className="text-gray-400">
            {tab === 'SCHEDULED' ? 'No upcoming sessions.' : tab === 'LIVE' ? 'No classes live right now.' : 'No past sessions found.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => (
            <div key={cls.id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <span className={`badge text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[cls.status]}`}>
                  {cls.status === 'LIVE' && '🔴 '}{cls.status}
                </span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{cls.title}</h3>
              {cls.description && <p className="text-sm text-gray-500 mb-3 line-clamp-2">{cls.description}</p>}
              <div className="text-sm text-gray-500 space-y-1 mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(cls.scheduledAt), 'MMM d, yyyy h:mm a')}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" /> {cls.duration} minutes
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" /> {cls.instructor?.name}
                </div>
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-primary-500" /> {cls.course?.title}
                </div>
              </div>
              <div className="flex gap-2">
                {cls.status === 'LIVE' && (
                  <Link to={`/live-classes/${cls.id}`} className="btn-primary flex-1 text-center text-sm py-2">
                    Join Now
                  </Link>
                )}
                {cls.status === 'SCHEDULED' && (
                  <Link to={`/live-classes/${cls.id}`} className="btn-secondary flex-1 text-center text-sm py-2 flex items-center justify-center gap-1">
                    View <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
                {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && cls.status === 'SCHEDULED' && (
                  <button onClick={() => updateStatusMutation.mutate({ id: cls.id, status: 'LIVE' })}
                    className="btn-primary text-sm py-2 flex items-center gap-1">
                    🔴 Start
                  </button>
                )}
                {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && cls.status === 'LIVE' && (
                  <button onClick={() => updateStatusMutation.mutate({ id: cls.id, status: 'ENDED' })}
                    className="btn-danger text-sm py-2">
                    End
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-5">Schedule Live Class</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input className="input-field" placeholder="Class title" value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea className="input-field min-h-[80px]" placeholder="What will you cover?"
                  value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Course *</label>
                <select className="input-field" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                  <option value="">Select a course</option>
                  {instructorCourses.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time *</label>
                  <input type="datetime-local" className="input-field" value={form.scheduledAt}
                    onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
                  <input type="number" className="input-field" min="30" max="180" value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => createMutation.mutate()}
                disabled={!form.title || !form.courseId || !form.scheduledAt || createMutation.isPending}
                className="btn-primary flex-1 disabled:opacity-50">
                {createMutation.isPending ? 'Scheduling…' : 'Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
