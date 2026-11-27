import React, { useState } from 'react';
import { Issue, BoardColumn, IssueStatus } from '../types';
import {
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  Paperclip,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

interface KanbanBoardProps {
  columns: BoardColumn[];
  issues: Issue[];
  onIssueClick: (issue: Issue) => void;
  onIssueStatusChange: (issueId: string, newStatus: string, newOrder?: number) => void;
  onQuickCreate: (status: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  columns,
  issues,
  onIssueClick,
  onIssueStatusChange,
  onQuickCreate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [draggedIssueId, setDraggedIssueId] = useState<string | null>(null);

  // Filter issues
  const filteredIssues = issues.filter((issue) => {
    const matchesSearch =
      issue.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      issue.key.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'ALL' || issue.type === typeFilter;
    const matchesPriority = priorityFilter === 'ALL' || issue.priority === priorityFilter;
    return matchesSearch && matchesType && matchesPriority;
  });

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">URGENT</span>;
      case 'HIGH':
        return <span className="text-[10px] font-semibold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded">HIGH</span>;
      case 'MEDIUM':
        return <span className="text-[10px] font-medium text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">MED</span>;
      default:
        return <span className="text-[10px] font-medium text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">LOW</span>;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'BUG':
        return <span className="text-[10px] font-bold text-red-600 bg-red-100 px-1 rounded flex items-center">● Bug</span>;
      case 'STORY':
        return <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1 rounded flex items-center">■ Story</span>;
      case 'EPIC':
        return <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-1 rounded flex items-center">▲ Epic</span>;
      default:
        return <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1 rounded flex items-center">✓ Task</span>;
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedIssueId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    const issueId = e.dataTransfer.getData('text/plain') || draggedIssueId;
    if (issueId) {
      onIssueStatusChange(issueId, columnId.toUpperCase());
    }
    setDraggedIssueId(null);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Controls Bar: Search & Filters */}
      <div className="p-4 bg-white border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search issues (key, summary)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-gray-50 border border-gray-300 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Types</option>
            <option value="STORY">Stories</option>
            <option value="TASK">Tasks</option>
            <option value="BUG">Bugs</option>
            <option value="EPIC">Epics</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <button
            onClick={() => onQuickCreate('TODO')}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1.5 shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Issue</span>
          </button>
        </div>
      </div>

      {/* Board Columns Grid */}
      <div className="flex-1 overflow-x-auto p-4 flex space-x-4 bg-slate-100/70">
        {columns.map((column) => {
          const colStatus = column.id.toUpperCase();
          const colIssues = filteredIssues.filter((i) => i.status.toUpperCase() === colStatus);

          return (
            <div
              key={column.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
              className="w-72 bg-slate-200/60 rounded-xl flex flex-col max-h-full border border-slate-300/60 shadow-xs shrink-0 select-none"
            >
              {/* Column Header */}
              <div className="p-3 flex items-center justify-between border-b border-slate-300/40">
                <div className="flex items-center space-x-2">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">{column.name}</h3>
                  <span className="text-xs font-bold text-slate-500 bg-slate-300/80 px-2 py-0.5 rounded-full">
                    {colIssues.length}
                  </span>
                </div>
                <button
                  onClick={() => onQuickCreate(column.id.toUpperCase())}
                  className="p-1 hover:bg-slate-300/70 rounded text-slate-600 transition"
                  title={`Add issue to ${column.name}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Card List */}
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {colIssues.map((issue) => (
                  <div
                    key={issue.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, issue.id)}
                    onClick={() => onIssueClick(issue)}
                    className="bg-white p-3 rounded-lg border border-slate-200/90 shadow-xs hover:shadow-md hover:border-blue-400 cursor-grab active:cursor-grabbing transition duration-150 group"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center space-x-1.5">
                        {getTypeBadge(issue.type)}
                        <span className="font-mono text-slate-500 font-semibold group-hover:text-blue-600 transition">
                          {issue.key}
                        </span>
                      </div>
                      {getPriorityBadge(issue.priority)}
                    </div>

                    <p className="text-xs font-medium text-slate-800 line-clamp-2 mb-2 leading-relaxed">
                      {issue.title}
                    </p>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 text-slate-400">
                      <div className="flex items-center space-x-2">
                        {issue._count && issue._count.comments > 0 && (
                          <span className="flex items-center space-x-0.5 text-[11px] text-slate-500">
                            <MessageSquare className="w-3 h-3" />
                            <span>{issue._count.comments}</span>
                          </span>
                        )}
                        {issue._count && issue._count.attachments > 0 && (
                          <span className="flex items-center space-x-0.5 text-[11px] text-slate-500">
                            <Paperclip className="w-3 h-3" />
                            <span>{issue._count.attachments}</span>
                          </span>
                        )}
                        {issue.storyPoints !== null && issue.storyPoints !== undefined && (
                          <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-1.5 py-0.5 rounded-full">
                            {issue.storyPoints} pts
                          </span>
                        )}
                      </div>

                      {issue.assignee ? (
                        <div
                          className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]"
                          title={`Assignee: ${issue.assignee.name}`}
                        >
                          {issue.assignee.name.charAt(0).toUpperCase()}
                        </div>
                      ) : (
                        <div
                          className="w-5 h-5 rounded-full bg-gray-200 text-gray-400 font-bold flex items-center justify-center text-[10px]"
                          title="Unassigned"
                        >
                          ?
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {colIssues.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400 border-2 border-dashed border-slate-300/70 rounded-lg">
                    No issues
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
