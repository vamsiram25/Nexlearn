import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, ArcElement, Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { paymentsApi } from '../services/api';
import { RevenueData } from '../types';
import { DollarSign, Users, BookOpen, Video, Plus, TrendingUp } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler);

export default function InstructorDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['instructor-revenue'],
    queryFn: () => paymentsApi.getRevenue(),
  });

  const revenue: RevenueData | undefined = data?.data?.data;

  const lineData = {
    labels: revenue?.revenueByMonth?.map((r) => r.month) ?? [],
    datasets: [
      {
        label: 'Revenue (USD)',
        data: revenue?.revenueByMonth?.map((r) => r.revenue) ?? [],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
      },
    ],
  };

  const barData = {
    labels: revenue?.revenueByCourse?.map((r) => r.courseTitle.slice(0, 20) + '…') ?? [],
    datasets: [
      {
        label: 'Revenue (USD)',
        data: revenue?.revenueByCourse?.map((r) => r.revenue) ?? [],
        backgroundColor: 'rgba(59,130,246,0.7)',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card p-6 h-28 bg-gray-100" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Instructor Dashboard</h1>
          <p className="text-gray-500 mt-1">Track your courses, students, and revenue</p>
        </div>
        <div className="flex gap-3">
          <Link to="/instructor/courses/create" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Course
          </Link>
          <Link to="/live-classes" className="btn-secondary flex items-center gap-2">
            <Video className="w-4 h-4" /> Live Classes
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Revenue', value: `$${(revenue?.totalRevenue ?? 0).toFixed(2)}`, icon: DollarSign, color: 'bg-green-100 text-green-600', change: 'Lifetime' },
          { label: 'Monthly Revenue', value: `$${(revenue?.monthlyRevenue ?? 0).toFixed(2)}`, icon: TrendingUp, color: 'bg-blue-100 text-blue-600', change: 'This month' },
          { label: 'Total Students', value: String(revenue?.totalStudents ?? 0), icon: Users, color: 'bg-purple-100 text-purple-600', change: 'Enrolled' },
          { label: 'Total Courses', value: String(revenue?.totalCourses ?? 0), icon: BookOpen, color: 'bg-orange-100 text-orange-600', change: 'Published' },
        ].map((s) => (
          <div key={s.label} className="card p-5">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{s.value}</div>
            <div className="text-sm text-gray-500 mt-0.5">{s.label}</div>
            <div className="text-xs text-gray-400 mt-1">{s.change}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Monthly Revenue (Last 12 Months)</h2>
          <Line data={lineData} options={chartOptions} />
        </div>
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Revenue by Course</h2>
          {(revenue?.revenueByCourse?.length ?? 0) === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No revenue data yet</div>
          ) : (
            <Bar data={barData} options={chartOptions} />
          )}
        </div>
      </div>

      {/* Course performance table */}
      {(revenue?.revenueByCourse?.length ?? 0) > 0 && (
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Course Performance</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Students</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {revenue?.revenueByCourse?.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-900">{r.courseTitle}</td>
                    <td className="px-5 py-3 text-right text-gray-600">{r.students}</td>
                    <td className="px-5 py-3 text-right font-medium text-green-600">${r.revenue.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
