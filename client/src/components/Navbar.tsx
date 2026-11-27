import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Project, Workspace } from '../types';
import { api } from '../services/api';
import {
  Layers,
  ChevronDown,
  Plus,
  Search,
  Bell,
  Sparkles,
  LogOut,
  User as UserIcon,
  Shield,
  CreditCard,
} from 'lucide-react';

interface NavbarProps {
  projects: Project[];
  activeProject: Project | null;
  onSelectProject: (p: Project) => void;
  onCreateProjectClick: () => void;
  onOpenBilling: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onCreateProjectClick,
  onOpenBilling,
}) => {
  const { user, workspaces, currentWorkspace, switchWorkspace, logout } = useAuth();
  const [showWorkspaceDropdown, setShowWorkspaceDropdown] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const getPlanBadge = (plan: string) => {
    switch (plan) {
      case 'ENTERPRISE':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'PRO':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <header className="h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between sticky top-0 z-40 select-none shadow-sm">
      {/* Left: Brand & Dropdowns */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2 font-bold text-jira-blue text-lg tracking-tight">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-md">
            <Layers className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline font-extrabold text-slate-900">
            Jira<span className="text-blue-600">SaaS</span>
          </span>
        </div>

        {/* Workspace Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowWorkspaceDropdown(!showWorkspaceDropdown)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-md hover:bg-gray-100 text-sm font-medium text-slate-700 border border-gray-200 transition"
          >
            <Shield className="w-4 h-4 text-blue-600" />
            <span className="max-w-[140px] truncate">{currentWorkspace?.name || 'Workspace'}</span>
            <span
              className={`text-xs px-1.5 py-0.5 rounded border font-semibold ${getPlanBadge(
                currentWorkspace?.plan || 'FREE'
              )}`}
            >
              {currentWorkspace?.plan || 'FREE'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          {showWorkspaceDropdown && (
            <div className="absolute left-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Workspaces ({workspaces.length})
              </div>
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setShowWorkspaceDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-blue-50 transition ${
                    ws.id === currentWorkspace?.id ? 'bg-blue-50/70 font-semibold text-blue-600' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getPlanBadge(ws.plan)}`}>
                    {ws.plan}
                  </span>
                </button>
              ))}
              <div className="border-t border-gray-100 mt-2 pt-2 px-3">
                <button
                  onClick={() => {
                    setShowWorkspaceDropdown(false);
                    const name = prompt('Enter new workspace name:');
                    if (name) {
                      api.createWorkspace(name).then(() => window.location.reload());
                    }
                  }}
                  className="w-full text-xs text-blue-600 font-semibold hover:text-blue-800 flex items-center space-x-1 py-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Workspace</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Project Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowProjectDropdown(!showProjectDropdown)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-md hover:bg-gray-100 text-sm font-medium text-slate-700 transition"
          >
            <span>Projects</span>
            {activeProject && (
              <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-mono">
                {activeProject.key}
              </span>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          {showProjectDropdown && (
            <div className="absolute left-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
              <div className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Projects ({projects.length})
              </div>
              {projects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    onSelectProject(p);
                    setShowProjectDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-blue-50 transition ${
                    p.id === activeProject?.id ? 'bg-blue-50/70 font-semibold text-blue-600' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-xs font-mono text-gray-400">[{p.key}]</span>
                </button>
              ))}
              <div className="border-t border-gray-100 mt-2 pt-2 px-3">
                <button
                  onClick={() => {
                    setShowProjectDropdown(false);
                    onCreateProjectClick();
                  }}
                  className="w-full text-xs text-blue-600 font-semibold hover:text-blue-800 flex items-center space-x-1 py-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Project</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Plan Upgrade, Search, Profile */}
      <div className="flex items-center space-x-3">
        {currentWorkspace?.plan === 'FREE' && (
          <button
            onClick={onOpenBilling}
            className="flex items-center space-x-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-sm transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Upgrade Plan</span>
          </button>
        )}

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center space-x-2 p-1.5 rounded-full hover:bg-gray-100 transition"
          >
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-sm font-semibold text-slate-800 truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                <div className="mt-1 flex items-center space-x-1">
                  <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                    Role: {currentWorkspace?.userRole || 'MEMBER'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  onOpenBilling();
                }}
                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-gray-50 flex items-center space-x-2"
              >
                <CreditCard className="w-4 h-4 text-gray-500" />
                <span>Billing & Plans</span>
              </button>

              <div className="border-t border-gray-100 my-1"></div>

              <button
                onClick={logout}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
