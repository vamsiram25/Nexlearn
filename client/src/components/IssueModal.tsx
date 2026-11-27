import React, { useState, useEffect } from 'react';
import { Issue, Comment, Attachment } from '../types';
import { api } from '../services/api';
import {
  X,
  MessageSquare,
  Paperclip,
  Calendar,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  User,
  Upload,
} from 'lucide-react';

interface IssueModalProps {
  issue: Issue | null;
  onClose: () => void;
  onIssueUpdated: (updated: Issue) => void;
  onIssueDeleted: (issueId: string) => void;
}

export const IssueModal: React.FC<IssueModalProps> = ({
  issue,
  onClose,
  onIssueUpdated,
  onIssueDeleted,
}) => {
  if (!issue) return null;

  const [title, setTitle] = useState(issue.title);
  const [description, setDescription] = useState(issue.description || '');
  const [status, setStatus] = useState(issue.status);
  const [priority, setPriority] = useState(issue.priority);
  const [type, setType] = useState(issue.type);
  const [storyPoints, setStoryPoints] = useState<number | ''>(issue.storyPoints ?? '');
  const [comments, setComments] = useState<Comment[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadDetails();
  }, [issue.id]);

  const loadDetails = async () => {
    try {
      const data = await api.getIssue(issue.id);
      setTitle(data.title);
      setDescription(data.description || '');
      setStatus(data.status);
      setPriority(data.priority);
      setType(data.type);
      setStoryPoints(data.storyPoints ?? '');
      setComments(data.comments || []);
      setAttachments(data.attachments || []);
    } catch (err) {
      console.error('Failed to load issue details:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updated = await api.updateIssue(issue.id, {
        title,
        description,
        status,
        priority,
        type,
        storyPoints: storyPoints === '' ? null : Number(storyPoints),
      });
      onIssueUpdated(updated);
    } catch (err) {
      console.error('Failed to save issue:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const added = await api.addComment(issue.id, newComment);
      setComments([...comments, added]);
      setNewComment('');
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const added = await api.uploadAttachment(issue.id, file);
      setAttachments([added, ...attachments]);
    } catch (err) {
      console.error('File upload failed:', err);
      alert('Upload failed. Please ensure file is under 10MB.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${issue.key}?`)) {
      try {
        await api.deleteIssue(issue.id);
        onIssueDeleted(issue.id);
        onClose();
      } catch (err) {
        console.error('Failed to delete issue:', err);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <span className="font-mono text-sm font-bold text-slate-700 bg-white border border-gray-200 px-2 py-0.5 rounded shadow-2xs">
              {issue.key}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              Created {new Date(issue.createdAt).toLocaleDateString()}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDelete}
              className="p-1.5 hover:bg-red-50 text-red-500 rounded-md transition"
              title="Delete Issue"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-1.5 hover:bg-gray-200 rounded-md transition">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Column */}
          <div className="md:col-span-2 space-y-6">
            {/* Title */}
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                Summary
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleSave}
                className="w-full text-base font-semibold text-slate-900 border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Description */}
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleSave}
                rows={5}
                placeholder="Add a detailed description..."
                className="w-full text-sm text-slate-700 border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Attachments Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Attachments ({attachments.length})</span>
                </label>
                <label className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer flex items-center space-x-1">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Uploading...' : 'Upload File'}</span>
                  <input type="file" onChange={handleFileUpload} className="hidden" disabled={isUploading} />
                </label>
              </div>

              <div className="space-y-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <Paperclip className="w-3.5 h-3.5 text-gray-400" />
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline truncate font-medium"
                      >
                        {att.originalName}
                      </a>
                      <span className="text-gray-400">({Math.round(att.size / 1024)} KB)</span>
                    </div>
                    <span className="text-gray-400 text-[10px]">
                      {new Date(att.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Comments Feed */}
            <div className="space-y-4 pt-4 border-t border-gray-200">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Comments & Discussion</span>
              </label>

              <form onSubmit={handleAddComment} className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Write a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 text-xs border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center space-x-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post</span>
                </button>
              </form>

              <div className="space-y-3">
                {comments.map((comment) => (
                  <div key={comment.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-800">{comment.user?.name || 'User'}</span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(comment.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{comment.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar / Meta Details */}
          <div className="bg-slate-50/80 p-4 rounded-xl border border-gray-200 space-y-4 h-fit">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Issue Details</h4>

            <div>
              <label className="text-xs text-gray-500 block mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  api.updateIssue(issue.id, { status: e.target.value }).then(onIssueUpdated);
                }}
                className="w-full text-xs bg-white border border-gray-300 rounded-md p-2 font-medium"
              >
                <option value="BACKLOG">Backlog</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value as any);
                  api.updateIssue(issue.id, { priority: e.target.value }).then(onIssueUpdated);
                }}
                className="w-full text-xs bg-white border border-gray-300 rounded-md p-2 font-medium"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 block mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as any);
                  api.updateIssue(issue.id, { type: e.target.value }).then(onIssueUpdated);
                }}
                className="w-full text-xs bg-white border border-gray-300 rounded-md p-2 font-medium"
              >
                <option value="STORY">Story</option>
                <option value="TASK">Task</option>
                <option value="BUG">Bug</option>
                <option value="EPIC">Epic</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 block mb-1">Story Points</label>
              <input
                type="number"
                min="0"
                value={storyPoints}
                onChange={(e) => setStoryPoints(e.target.value === '' ? '' : Number(e.target.value))}
                onBlur={handleSave}
                className="w-full text-xs bg-white border border-gray-300 rounded-md p-2 font-medium"
                placeholder="Estimate points (e.g. 5)"
              />
            </div>

            <div className="pt-2 border-t border-gray-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Reporter:</span>
                <span className="font-medium text-slate-700">{issue.reporter?.name || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Sprint:</span>
                <span className="font-medium text-slate-700">{issue.sprint?.name || 'Backlog'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
