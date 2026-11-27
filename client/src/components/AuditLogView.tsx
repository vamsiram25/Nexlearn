import React, { useState, useEffect } from 'react';
import { AuditLog } from '../types';
import { api } from '../services/api';
import { History, Shield, Filter, Search } from 'lucide-react';

export const AuditLogView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, [entityFilter]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.getAuditLogs({ entityType: entityFilter || undefined });
      setLogs(res.logs || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <History className="w-5 h-5 text-blue-600" />
            <span>Tenant Audit Trail & Security Logs</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Immutable log of all issue updates, sprint states, member roles, and billing events.
          </p>
        </div>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="text-xs border border-gray-300 rounded-md px-3 py-1.5 font-medium bg-white focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Entities</option>
          <option value="ISSUE">Issues</option>
          <option value="SPRINT">Sprints</option>
          <option value="PROJECT">Projects</option>
          <option value="MEMBER">Members</option>
          <option value="BILLING">Billing</option>
          <option value="WEBHOOK">Webhooks</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Action</th>
              <th className="p-3.5">Entity</th>
              <th className="p-3.5">User</th>
              <th className="p-3.5">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50/80">
                <td className="p-3.5 text-gray-400 font-mono text-[11px] whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="p-3.5">
                  <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-[10px]">
                    {log.action}
                  </span>
                </td>
                <td className="p-3.5 font-medium text-slate-700">{log.entityType}</td>
                <td className="p-3.5 text-slate-600">{log.user?.name || log.userId || 'System'}</td>
                <td className="p-3.5 text-gray-500 font-mono text-[11px] truncate max-w-xs">
                  {typeof log.detailsParsed === 'object'
                    ? JSON.stringify(log.detailsParsed)
                    : log.details}
                </td>
              </tr>
            ))}

            {logs.length === 0 && !loading && (
              <tr>
                <td colSpan={5} className="text-center py-8 text-xs text-slate-400">
                  No audit logs recorded for this criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
