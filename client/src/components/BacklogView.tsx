import React, { useState } from 'react';
import { Sprint, Issue } from '../types';
import {
  Play,
  CheckCircle,
  Plus,
  Calendar,
  Layers,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Flame,
} from 'lucide-react';

interface BacklogViewProps {
  sprints: Sprint[];
  issues: Issue[];
  onStartSprint: (sprintId: string) => void;
  onCompleteSprint: (sprintId: string) => void;
  onCreateSprint: (name: string, goal: string) => void;
  onIssueClick: (issue: Issue) => void;
  onMoveToSprint: (issueId: string, sprintId: string | null) => void;
  onCreateIssueClick: () => void;
}

export const BacklogView: React.FC<BacklogViewProps> = ({
  sprints,
  issues,
  onStartSprint,
  onCompleteSprint,
  onCreateSprint,
  onIssueClick,
  onMoveToSprint,
  onCreateIssueClick,
}) => {
  const [showCreateSprint, setShowCreateSprint] = useState(false);
  const [newSprintName, setNewSprintName] = useState('');
  const [newSprintGoal, setNewSprintGoal] = useState('');

  const activeSprints = sprints.filter((s) => s.status === 'ACTIVE');
  const plannedSprints = sprints.filter((s) => s.status === 'PLANNED');
  const completedSprints = sprints.filter((s) => s.status === 'COMPLETED');

  // Issues not assigned to any sprint
  const backlogIssues = issues.filter((i) => !i.sprintId);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSprintName.trim()) return;
    onCreateSprint(newSprintName, newSprintGoal);
    setNewSprintName('');
    setNewSprintGoal('');
    setShowCreateSprint(false);
  };

  const renderIssueRow = (issue: Issue) => (
    <div
      key={issue.id}
      onClick={() => onIssueClick(issue)}
      className="bg-white border border-gray-200 hover:border-blue-400 p-2.5 rounded-lg flex items-center justify-between shadow-xs hover:shadow-sm cursor-pointer transition"
    >
      <div className="flex items-center space-x-3">
        <span
          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
            issue.type === 'BUG'
              ? 'bg-red-100 text-red-700'
              : issue.type === 'STORY'
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-blue-100 text-blue-700'
          }`}
        >
          {issue.type}
        </span>
        <span className="font-mono text-xs font-semibold text-slate-500">{issue.key}</span>
        <span className="text-xs font-medium text-slate-800 hover:text-blue-600 transition truncate max-w-md">
          {issue.title}
        </span>
      </div>

      <div className="flex items-center space-x-3">
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
            issue.status === 'DONE'
              ? 'bg-green-100 text-green-700'
              : issue.status === 'IN_PROGRESS'
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          {issue.status}
        </span>

        {issue.storyPoints !== null && issue.storyPoints !== undefined && (
          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
            {issue.storyPoints}
          </span>
        )}

        {/* Sprint Assignment Quick Selector */}
        <select
          value={issue.sprintId || 'backlog'}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const val = e.target.value === 'backlog' ? null : e.target.value;
            onMoveToSprint(issue.id, val);
          }}
          className="text-xs border border-gray-200 rounded px-2 py-1 text-slate-600 bg-gray-50 hover:bg-white"
        >
          <option value="backlog">Backlog</option>
          {sprints
            .filter((s) => s.status !== 'COMPLETED')
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.status})
              </option>
            ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Backlog & Sprints</h1>
          <p className="text-xs text-slate-500">
            Plan team iterations, commit issues, and monitor sprint velocities.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowCreateSprint(true)}
            className="bg-white border border-gray-300 hover:bg-gray-50 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Sprint</span>
          </button>
          <button
            onClick={onCreateIssueClick}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1.5 transition shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Issue</span>
          </button>
        </div>
      </div>

      {/* Modal: Create Sprint */}
      {showCreateSprint && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Create New Sprint</h2>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Sprint Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Sprint 1 - Core MVP"
                value={newSprintName}
                onChange={(e) => setNewSprintName(e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Sprint Goal (optional)</label>
              <textarea
                placeholder="What is the team delivering in this sprint?"
                value={newSprintGoal}
                onChange={(e) => setNewSprintGoal(e.target.value)}
                rows={3}
                className="w-full text-sm border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateSprint(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-gray-100 rounded-md font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold"
              >
                Create Sprint
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Sprints */}
      {activeSprints.map((sprint) => {
        const sprintIssues = issues.filter((i) => i.sprintId === sprint.id);
        const totalPoints = sprintIssues.reduce((sum, i) => sum + (i.storyPoints || 0), 0);

        return (
          <div key={sprint.id} className="bg-blue-50/40 border border-blue-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="text-sm font-bold text-slate-900">{sprint.name}</h3>
                <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
                  ACTIVE
                </span>
                {sprint.goal && <span className="text-xs text-slate-500">Goal: {sprint.goal}</span>}
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-xs text-slate-600 font-semibold">
                  {sprintIssues.length} issues · {totalPoints} pts
                </span>
                <button
                  onClick={() => onCompleteSprint(sprint.id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1 shadow-xs transition"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Complete Sprint</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {sprintIssues.map(renderIssueRow)}
              {sprintIssues.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400 bg-white/60 border border-dashed border-blue-200 rounded-lg">
                  No issues assigned to this sprint yet. Use the dropdown below to plan issues.
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Planned Sprints */}
      {plannedSprints.map((sprint) => {
        const sprintIssues = issues.filter((i) => i.sprintId === sprint.id);
        const totalPoints = sprintIssues.reduce((sum, i) => sum + (i.storyPoints || 0), 0);

        return (
          <div key={sprint.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <h3 className="text-sm font-bold text-slate-800">{sprint.name}</h3>
                <span className="text-xs bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded-full">
                  PLANNED
                </span>
                {sprint.goal && <span className="text-xs text-slate-500 italic">Goal: {sprint.goal}</span>}
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-xs text-slate-500">
                  {sprintIssues.length} issues · {totalPoints} pts
                </span>
                <button
                  onClick={() => onStartSprint(sprint.id)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1 shadow-xs transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Sprint</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {sprintIssues.map(renderIssueRow)}
              {sprintIssues.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400 bg-slate-50/50 border border-dashed border-gray-200 rounded-lg">
                  Drag or select issues to plan for this sprint
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Backlog Section */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h3 className="text-sm font-bold text-slate-800">Product Backlog</h3>
            <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full">
              {backlogIssues.length} issues
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {backlogIssues.map(renderIssueRow)}
          {backlogIssues.length === 0 && (
            <div className="text-center py-8 text-xs text-slate-400 bg-slate-50 border border-dashed border-gray-200 rounded-lg">
              Backlog is empty. Click "+ Create Issue" to add new tasks.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
