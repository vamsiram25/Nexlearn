import React, { useState } from 'react';
import { BoardColumn } from '../types';
import { api } from '../services/api';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, Sliders } from 'lucide-react';

interface WorkflowManagerProps {
  boardId: string;
  initialColumns: BoardColumn[];
  onWorkflowSaved: (columns: BoardColumn[]) => void;
}

export const WorkflowManager: React.FC<WorkflowManagerProps> = ({
  boardId,
  initialColumns,
  onWorkflowSaved,
}) => {
  const [columns, setColumns] = useState<BoardColumn[]>(initialColumns);
  const [newColName, setNewColName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;

    const id = newColName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    setColumns([...columns, { id, name: newColName.trim() }]);
    setNewColName('');
  };

  const handleRemove = (index: number) => {
    if (columns.length <= 2) {
      alert('A workflow must have at least 2 columns');
      return;
    }
    setColumns(columns.filter((_, i) => i !== index));
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= columns.length) return;

    const updated = [...columns];
    const temp = updated[index];
    updated[index] = updated[target];
    updated[target] = temp;
    setColumns(updated);
  };

  const handleSaveWorkflow = async () => {
    setIsSaving(true);
    setMessage('');
    try {
      await api.updateBoardWorkflow(boardId, columns);
      onWorkflowSaved(columns);
      setMessage('Workflow updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <Sliders className="w-5 h-5 text-blue-600" />
          <span>Custom Workflow & Column Configuration</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Customize the issue status lifecycle for your Kanban board. Reorder stages or create new states.
        </p>
      </div>

      {message && (
        <div
          className={`p-3 text-xs rounded-lg ${
            message.startsWith('Error')
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}
        >
          {message}
        </div>
      )}

      {/* Add new Column */}
      <form onSubmit={handleAddColumn} className="flex space-x-2 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <input
          type="text"
          placeholder="New stage name (e.g. Quality Assurance, UAT)..."
          value={newColName}
          onChange={(e) => setNewColName(e.target.value)}
          className="flex-1 text-xs border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-md flex items-center space-x-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Stage</span>
        </button>
      </form>

      {/* Column Stages List */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-2">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
          Stages Sequence ({columns.length})
        </div>
        {columns.map((col, index) => (
          <div
            key={col.id}
            className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs"
          >
            <div className="flex items-center space-x-3">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[11px]">
                {index + 1}
              </span>
              <span className="font-semibold text-slate-800">{col.name}</span>
              <span className="text-[10px] text-gray-400 font-mono">[{col.id}]</span>
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => handleMove(index, 'up')}
                disabled={index === 0}
                className="p-1 text-gray-500 hover:bg-gray-200 rounded disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleMove(index, 'down')}
                disabled={index === columns.length - 1}
                className="p-1 text-gray-500 hover:bg-gray-200 rounded disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleRemove(index)}
                className="p-1 text-red-500 hover:bg-red-50 rounded ml-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        <div className="pt-4 flex justify-end">
          <button
            onClick={handleSaveWorkflow}
            disabled={isSaving}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-md flex items-center space-x-1.5 shadow-xs transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Workflow'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
