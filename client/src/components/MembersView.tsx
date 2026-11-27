import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Users, UserPlus, Trash2, Shield, Mail } from 'lucide-react';

export const MembersView: React.FC = () => {
  const { currentWorkspace } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [showInvite, setShowInvite] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadMembers();
  }, [currentWorkspace?.id]);

  const loadMembers = async () => {
    if (!currentWorkspace) return;
    try {
      const ws = await api.getWorkspace(currentWorkspace.id);
      setMembers(ws.members || []);
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !currentWorkspace) return;
    setError('');

    try {
      await api.inviteMember(currentWorkspace.id, inviteEmail.trim(), inviteRole);
      setInviteEmail('');
      setShowInvite(false);
      loadMembers();
    } catch (err: any) {
      setError(err.message || 'Failed to invite member');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!currentWorkspace) return;
    try {
      await api.updateMemberRole(currentWorkspace.id, userId, newRole);
      loadMembers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRemove = async (userId: string) => {
    if (!currentWorkspace) return;
    if (window.confirm('Remove this member from the workspace?')) {
      try {
        await api.removeMember(currentWorkspace.id, userId);
        loadMembers();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Workspace Team Members</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage user roles and permissions within this isolated tenant.
          </p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1.5 transition"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Invite Member</span>
        </button>
      </div>

      {/* Modal: Invite Member */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleInvite}
            className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Invite Team Member</h2>

            {error && (
              <div className="p-2.5 bg-red-50 text-red-700 text-xs rounded-md border border-red-200">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="colleague@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full text-xs border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Role & Permissions</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full text-xs border border-gray-300 rounded-md p-2 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-medium"
              >
                <option value="ADMIN">ADMIN (Full management & billing)</option>
                <option value="MEMBER">MEMBER (Create issues & sprints)</option>
                <option value="VIEWER">VIEWER (Read-only + comments)</option>
              </select>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-gray-100 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold"
              >
                Send Invitation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Members Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
              <th className="p-3.5">User</th>
              <th className="p-3.5">Role</th>
              <th className="p-3.5">Joined</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50/80">
                <td className="p-3.5 flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                    {m.user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">{m.user?.name}</div>
                    <div className="text-gray-400">{m.user?.email}</div>
                  </div>
                </td>

                <td className="p-3.5">
                  <select
                    value={m.role}
                    disabled={m.role === 'OWNER'}
                    onChange={(e) => handleRoleChange(m.userId, e.target.value)}
                    className="border border-gray-200 rounded px-2 py-1 bg-white font-semibold text-slate-700 disabled:bg-gray-100"
                  >
                    <option value="OWNER" disabled>
                      OWNER
                    </option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="MEMBER">MEMBER</option>
                    <option value="VIEWER">VIEWER</option>
                  </select>
                </td>

                <td className="p-3.5 text-gray-400">
                  {new Date(m.createdAt).toLocaleDateString()}
                </td>

                <td className="p-3.5 text-right">
                  {m.role !== 'OWNER' && (
                    <button
                      onClick={() => handleRemove(m.userId)}
                      className="p-1 hover:bg-red-50 text-red-500 rounded transition"
                      title="Remove Member"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
