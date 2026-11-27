import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar, ViewType } from './components/Sidebar';
import { KanbanBoard } from './components/KanbanBoard';
import { BacklogView } from './components/BacklogView';
import { AnalyticsView } from './components/AnalyticsView';
import { MembersView } from './components/MembersView';
import { WorkflowManager } from './components/WorkflowManager';
import { WebhooksView } from './components/WebhooksView';
import { BillingView } from './components/BillingView';
import { AuditLogView } from './components/AuditLogView';
import { IssueModal } from './components/IssueModal';
import { AuthModal } from './components/AuthModal';
import { Project, Board, BoardColumn, Issue, Sprint } from './types';
import { api } from './services/api';
import { Plus, Activity } from 'lucide-react';

export const App: React.FC = () => {
  const { user, currentWorkspace, loading } = useAuth();

  const [currentView, setCurrentView] = useState<ViewType>('board');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeBoard, setActiveBoard] = useState<Board | null>(null);
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  // Modals
  const [showCreateIssue, setShowCreateIssue] = useState(false);
  const [newIssueStatus, setNewIssueStatus] = useState('TODO');
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjKey, setNewProjKey] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');

  // New Issue form state
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [issueType, setIssueType] = useState('TASK');
  const [issuePriority, setIssuePriority] = useState('MEDIUM');
  const [issuePoints, setIssuePoints] = useState<number | ''>('');

  useEffect(() => {
    if (user && currentWorkspace) {
      loadProjects();
    }
  }, [user, currentWorkspace?.id]);

  useEffect(() => {
    if (activeProject) {
      loadProjectData(activeProject.id);
    }
  }, [activeProject?.id]);

  const loadProjects = async () => {
    try {
      const projs = await api.getProjects();
      setProjects(projs);
      if (projs.length > 0) {
        setActiveProject(projs[0]);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const loadProjectData = async (projectId: string) => {
    try {
      // Load boards
      const boards = await api.getBoards(projectId);
      if (boards.length > 0) {
        const board = boards[0];
        setActiveBoard(board);
        try {
          const parsedCols = JSON.parse(board.columns);
          setColumns(parsedCols);
        } catch {
          setColumns([
            { id: 'backlog', name: 'Backlog' },
            { id: 'todo', name: 'To Do' },
            { id: 'in_progress', name: 'In Progress' },
            { id: 'in_review', name: 'In Review' },
            { id: 'done', name: 'Done' },
          ]);
        }
      }

      // Load issues
      const issueList = await api.getIssues({ projectId });
      setIssues(issueList);

      // Load sprints
      const sprintList = await api.getSprints(projectId);
      setSprints(sprintList);
    } catch (err) {
      console.error('Failed to load project data:', err);
    }
  };

  const handleIssueStatusChange = async (issueId: string, newStatus: string) => {
    // Optimistic UI update
    setIssues((prev) =>
      prev.map((i) => (i.id === issueId ? { ...i, status: newStatus } : i))
    );

    try {
      await api.updateIssue(issueId, { status: newStatus });
    } catch (err) {
      console.error('Failed to update issue status:', err);
      if (activeProject) loadProjectData(activeProject.id);
    }
  };

  const handleCreateIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim() || !activeProject) return;

    try {
      const created = await api.createIssue({
        projectId: activeProject.id,
        title: issueTitle.trim(),
        description: issueDesc.trim(),
        type: issueType,
        status: newIssueStatus,
        priority: issuePriority,
        storyPoints: issuePoints === '' ? null : Number(issuePoints),
      });

      setIssues([created, ...issues]);
      setIssueTitle('');
      setIssueDesc('');
      setShowCreateIssue(false);
    } catch (err: any) {
      alert(`Failed to create issue: ${err.message}`);
    }
  };

  const handleCreateProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim() || !newProjKey.trim()) return;

    try {
      const created = await api.createProject({
        name: newProjName.trim(),
        key: newProjKey.trim().toUpperCase(),
        description: newProjDesc.trim(),
      });

      setProjects([...projects, created]);
      setActiveProject(created);
      setShowCreateProject(false);
      setNewProjName('');
      setNewProjKey('');
      setNewProjDesc('');
    } catch (err: any) {
      alert(`Failed to create project: ${err.message}`);
    }
  };

  const handleStartSprint = async (sprintId: string) => {
    try {
      await api.startSprint(sprintId);
      if (activeProject) loadProjectData(activeProject.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCompleteSprint = async (sprintId: string) => {
    try {
      await api.completeSprint(sprintId);
      if (activeProject) loadProjectData(activeProject.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateSprint = async (name: string, goal: string) => {
    if (!activeProject) return;
    try {
      await api.createSprint({ projectId: activeProject.id, name, goal });
      if (activeProject) loadProjectData(activeProject.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleMoveToSprint = async (issueId: string, sprintId: string | null) => {
    try {
      await api.updateIssue(issueId, { sprintId });
      setIssues((prev) =>
        prev.map((i) => (i.id === issueId ? { ...i, sprintId } : i))
      );
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <Activity className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        <span>Initializing tenant session...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthModal />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        projects={projects}
        activeProject={activeProject}
        onSelectProject={(p) => setActiveProject(p)}
        onCreateProjectClick={() => setShowCreateProject(true)}
        onOpenBilling={() => setCurrentView('billing')}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          currentView={currentView}
          onSelectView={setCurrentView}
          projectName={activeProject?.name}
          projectKey={activeProject?.key}
        />

        <main className="flex-1 overflow-y-auto">
          {currentView === 'board' && (
            <KanbanBoard
              columns={columns}
              issues={issues}
              onIssueClick={(issue) => setSelectedIssue(issue)}
              onIssueStatusChange={handleIssueStatusChange}
              onQuickCreate={(status) => {
                setNewIssueStatus(status);
                setShowCreateIssue(true);
              }}
            />
          )}

          {currentView === 'backlog' && (
            <BacklogView
              sprints={sprints}
              issues={issues}
              onStartSprint={handleStartSprint}
              onCompleteSprint={handleCompleteSprint}
              onCreateSprint={handleCreateSprint}
              onIssueClick={(issue) => setSelectedIssue(issue)}
              onMoveToSprint={handleMoveToSprint}
              onCreateIssueClick={() => {
                setNewIssueStatus('BACKLOG');
                setShowCreateIssue(true);
              }}
            />
          )}

          {currentView === 'analytics' && <AnalyticsView />}

          {currentView === 'members' && <MembersView />}

          {currentView === 'workflows' && activeBoard && (
            <WorkflowManager
              boardId={activeBoard.id}
              initialColumns={columns}
              onWorkflowSaved={(cols) => setColumns(cols)}
            />
          )}

          {currentView === 'webhooks' && <WebhooksView />}

          {currentView === 'billing' && <BillingView />}

          {currentView === 'audit' && <AuditLogView />}
        </main>
      </div>

      {/* Modal: View/Edit Issue Details */}
      {selectedIssue && (
        <IssueModal
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          onIssueUpdated={(updated) => {
            setIssues((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
            setSelectedIssue(updated);
          }}
          onIssueDeleted={(deletedId) => {
            setIssues((prev) => prev.filter((i) => i.id !== deletedId));
            setSelectedIssue(null);
          }}
        />
      )}

      {/* Modal: Quick Create Issue */}
      {showCreateIssue && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateIssueSubmit}
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Create New Issue</h2>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Summary *</label>
              <input
                type="text"
                required
                placeholder="What needs to be done?"
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                className="w-full text-xs border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Description</label>
              <textarea
                placeholder="Provide acceptance criteria and steps..."
                value={issueDesc}
                onChange={(e) => setIssueDesc(e.target.value)}
                rows={3}
                className="w-full text-xs border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Issue Type</label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full text-xs border border-gray-300 rounded-lg p-2 bg-white"
                >
                  <option value="TASK">Task</option>
                  <option value="STORY">Story</option>
                  <option value="BUG">Bug</option>
                  <option value="EPIC">Epic</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Priority</label>
                <select
                  value={issuePriority}
                  onChange={(e) => setIssuePriority(e.target.value)}
                  className="w-full text-xs border border-gray-300 rounded-lg p-2 bg-white"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Story Points</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 5"
                value={issuePoints}
                onChange={(e) => setIssuePoints(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full text-xs border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateIssue(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-gray-100 rounded-md font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold"
              >
                Create Issue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create Project */}
      {showCreateProject && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateProjectSubmit}
            className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Create New Project</h2>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Project Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Cloud Infrastructure"
                value={newProjName}
                onChange={(e) => {
                  setNewProjName(e.target.value);
                  if (!newProjKey) {
                    setNewProjKey(
                      e.target.value
                        .replace(/[^a-zA-Z]/g, '')
                        .slice(0, 4)
                        .toUpperCase()
                    );
                  }
                }}
                className="w-full text-xs border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Project Key *</label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="e.g. CLOUD"
                value={newProjKey}
                onChange={(e) => setNewProjKey(e.target.value.toUpperCase())}
                className="w-full text-xs font-mono border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none uppercase"
              />
              <span className="text-[10px] text-gray-400">Used as issue prefix (e.g. CLOUD-101)</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Description</label>
              <textarea
                placeholder="What is this project about?"
                value={newProjDesc}
                onChange={(e) => setNewProjDesc(e.target.value)}
                rows={3}
                className="w-full text-xs border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateProject(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-gray-100 rounded-md font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default App;
