import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../services/api';
import { AdminDashboard as AdminData, User } from '../types';
import toast from 'react-hot-toast';
import { Users, BookOpen, TrendingUp, DollarSign, Search } from 'lucide-react';
import { useState } from 'react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement);

const ROLE_COLORS = { STUDENT: '#3b82f6', INSTRUCTOR: '#8b5cf6', ADMIN: '#ef4444' };

export default function AdminDashboard() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: dashData } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.getDashboard(),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => adminApi.getUsers(search ? { search } : {}),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      adminApi.updateUserRole(userId, role),
    onSuccess: () => { toast.success('Role updated'); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to update role'),
  });

  const dashboard: AdminData | undefined = dashData?.data?.data;
  const users: User[] = usersData?.data?.data ?? [];

  const doughnutData = {
    labels: dashboard?.usersByRole?.map((r) => r.role) ?? [],
    datasets: [{
      data: dashboard?.usersByRole?.map((r) => r.count) ?? [],
      backgroundColor: ['#3b82f6', '#8b5cf6', '#ef4444'],
      borderWidth: 0,
    }],
  };

  const lineData = {
    labels: dashboard?.signupsByMonth?.map((s) => s.month) ?? [],
    datasets: [{
      label: 'Signups',
      data: dashboard?.signupsByMonth?.map((s) => s.count) ?? [],
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59,130,246,0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Platform-wide analytics and management</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Users', value: dashboard?.stats.totalUsers ?? 0, icon: Users, color: 'bg-blue-100 text-blue-600' },
          { label: 'Total Courses', value: dashboard?.stats.totalCourses ?? 0, icon: BookOpen, color: 'bg-purple-100 text-purple-600' },
          { label: 'Enrollments', value: dashboard?.stats.totalEnrollments ?? 0, icon: TrendingUp, color: 'bg-green-100 text-green-600' },
          { label: 'Revenue', value: `$${(dashboard?.stats.totalRevenue ?? 0).toFixed(0)}`, icon: DollarSign, color: 'bg-orange-100 text-orange-600' },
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

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">User Signups (Last 6 Months)</h2>
          <Line data={lineData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
        </div>
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Users by Role</h2>
          <div className="flex items-center justify-center">
            <div className="w-64">
              <Doughnut data={doughnutData} options={{ responsive: true }} />
            </div>
          </div>
          <div className="flex gap-4 justify-center mt-3">
            {dashboard?.usersByRole?.map((r) => (
              <div key={r.role} className="flex items-center gap-1.5 text-sm">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: (ROLE_COLORS as any)[r.role] ?? '#gray' }} />
                <span className="text-gray-600">{r.role}: {r.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Management */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-4 flex-wrap">
          <h2 className="text-base font-semibold text-gray-900">User Management</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="input-field pl-9 py-2 w-56 text-sm" placeholder="Search users…"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Email</th>
                <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Joined</th>
                <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Change Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-medium text-sm">
                        {u.name?.[0]}
                      </div>
                      <span className="font-medium text-gray-900">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-500 hidden sm:table-cell">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`badge text-xs font-medium ${u.role === 'ADMIN' ? 'badge-danger' : u.role === 'INSTRUCTOR' ? 'badge-warning' : 'badge-primary'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 hidden lg:table-cell text-xs">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <select
                      className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      value={u.role}
                      onChange={(e) => updateRoleMutation.mutate({ userId: u.id, role: e.target.value })}>
                      <option value="STUDENT">Student</option>
                      <option value="INSTRUCTOR">Instructor</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="text-center py-8 text-gray-400 text-sm">No users found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
