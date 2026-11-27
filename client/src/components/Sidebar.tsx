import React from 'react';
import {
  Kanban,
  ListTodo,
  Users,
  BarChart3,
  Sliders,
  Webhook,
  CreditCard,
  History,
  FolderGit2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type ViewType =
  | 'board'
  | 'backlog'
  | 'members'
  | 'analytics'
  | 'workflows'
  | 'webhooks'
  | 'billing'
  | 'audit';

interface SidebarProps {
  currentView: ViewType;
  onSelectView: (view: ViewType) => void;
  projectName?: string;
  projectKey?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  projectName,
  projectKey,
}) => {
  const { currentWorkspace } = useAuth();
  const isAdmin = currentWorkspace?.userRole === 'OWNER' || currentWorkspace?.userRole === 'ADMIN';

  const menuItems = [
    { id: 'board', label: 'Kanban Board', icon: Kanban, section: 'PLANNING' },
    { id: 'backlog', label: 'Backlog & Sprints', icon: ListTodo, section: 'PLANNING' },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3, section: 'PLANNING' },
    { id: 'members', label: 'Team Members', icon: Users, section: 'WORKSPACE' },
    { id: 'workflows', label: 'Custom Workflows', icon: Sliders, section: 'WORKSPACE' },
    { id: 'webhooks', label: 'Webhooks & APIs', icon: Webhook, section: 'WORKSPACE', adminOnly: true },
    { id: 'billing', label: 'Billing & Limits', icon: CreditCard, section: 'WORKSPACE' },
    { id: 'audit', label: 'Audit Trail', icon: History, section: 'WORKSPACE', adminOnly: true },
  ];

  const planningItems = menuItems.filter((i) => i.section === 'PLANNING');
  const workspaceItems = menuItems.filter((i) => i.section === 'WORKSPACE');

  return (
    <aside className="w-64 bg-slate-50 border-r border-gray-200 flex flex-col h-[calc(100vh-3.5rem)] select-none shrink-0">
      {/* Project Banner */}
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded bg-blue-100 text-blue-700 flex items-center justify-center font-bold font-mono shadow-sm">
            {projectKey || 'PRJ'}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-800 truncate">{projectName || 'Project'}</h2>
            <p className="text-xs text-gray-500 font-mono">Software Project</p>
          </div>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-6">
        <div>
          <div className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
            Planning & Delivery
          </div>
          <div className="space-y-1">
            {planningItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectView(item.id as ViewType)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-100/80 text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-gray-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
            Settings & Platform
          </div>
          <div className="space-y-1">
            {workspaceItems.map((item) => {
              if (item.adminOnly && !isAdmin) return null;
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectView(item.id as ViewType)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-100/80 text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-gray-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tenant Context Footer */}
      <div className="p-3 border-t border-gray-200 bg-white">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="truncate">Tenant: {currentWorkspace?.slug}</span>
          <span className="font-mono text-[10px] bg-slate-100 px-1 rounded">isolated</span>
        </div>
      </div>
    </aside>
  );
};
