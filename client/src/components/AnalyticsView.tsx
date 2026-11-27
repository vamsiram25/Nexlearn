import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  BarChart3,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  Clock,
  Activity,
  Flame,
} from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const res = await api.getAnalytics();
      setData(res);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-gray-500 flex items-center justify-center space-x-2">
        <Activity className="w-5 h-5 animate-spin text-blue-600" />
        <span>Loading analytics & velocity reports...</span>
      </div>
    );
  }

  const { summary, activeSprint, recentActivity } = data || {};

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Workspace Analytics & Reports</h1>
        <p className="text-xs text-slate-500">
          Real-time metrics, sprint burndown, and issue distribution across the platform.
        </p>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500 uppercase">Total Issues</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{summary?.totalIssues || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-emerald-600 uppercase">Completed</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {summary?.byStatus?.DONE || 0}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-blue-600 uppercase">In Progress</span>
          <div className="text-2xl font-bold text-blue-700 mt-1">
            {summary?.byStatus?.IN_PROGRESS || 0}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-red-600 uppercase">Urgent Items</span>
          <div className="text-2xl font-bold text-red-700 mt-1">
            {summary?.byPriority?.URGENT || 0}
          </div>
        </div>
      </div>

      {/* Sprint Burndown / Velocity Card */}
      {activeSprint ? (
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Flame className="w-5 h-5 text-orange-500" />
              <h3 className="text-sm font-bold text-slate-800">
                Active Sprint Burndown: {activeSprint.sprintName}
              </h3>
            </div>
            <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
              {activeSprint.completionRate}% Completed
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full transition-all duration-500"
              style={{ width: `${activeSprint.completionRate}%` }}
            ></div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs">
            <div>
              <span className="text-gray-400">Total Story Points</span>
              <p className="font-bold text-slate-800 text-sm">{activeSprint.totalPoints} pts</p>
            </div>
            <div>
              <span className="text-gray-400">Completed Points</span>
              <p className="font-bold text-emerald-600 text-sm">{activeSprint.completedPoints} pts</p>
            </div>
            <div>
              <span className="text-gray-400">Remaining Points</span>
              <p className="font-bold text-amber-600 text-sm">{activeSprint.remainingPoints} pts</p>
            </div>
            <div>
              <span className="text-gray-400">Target End Date</span>
              <p className="font-bold text-slate-800 text-sm">
                {activeSprint.endDate ? new Date(activeSprint.endDate).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center text-xs text-gray-500 shadow-xs">
          No active sprint running currently. Start a sprint in Backlog to see real-time burndown charts.
        </div>
      )}

      {/* Distribution Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Priority Breakdown */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Issue Distribution by Priority
          </h3>
          <div className="space-y-2 text-xs">
            {['URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => {
              const count = summary?.byPriority?.[p] || 0;
              const total = summary?.totalIssues || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={p} className="space-y-1">
                  <div className="flex justify-between text-slate-600 font-medium">
                    <span>{p}</span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        p === 'URGENT'
                          ? 'bg-red-500'
                          : p === 'HIGH'
                          ? 'bg-orange-500'
                          : p === 'MEDIUM'
                          ? 'bg-amber-500'
                          : 'bg-slate-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Issue Type Breakdown */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Issue Distribution by Type
          </h3>
          <div className="space-y-2 text-xs">
            {['STORY', 'TASK', 'BUG', 'EPIC'].map((t) => {
              const count = summary?.byType?.[t] || 0;
              const total = summary?.totalIssues || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={t} className="space-y-1">
                  <div className="flex justify-between text-slate-600 font-medium">
                    <span>{t}</span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        t === 'BUG'
                          ? 'bg-red-500'
                          : t === 'STORY'
                          ? 'bg-emerald-500'
                          : t === 'EPIC'
                          ? 'bg-purple-500'
                          : 'bg-blue-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
