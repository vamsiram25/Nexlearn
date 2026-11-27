import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Workspace } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, workspaceName?: string) => Promise<void>;
  logout: () => void;
  switchWorkspace: (workspaceId: string) => void;
  refreshWorkspace: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initAuth();
  }, []);

  const initAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const userData = await api.getCurrentUser();
      setUser({
        id: userData.id,
        name: userData.name,
        email: userData.email,
        avatarUrl: userData.avatarUrl,
      });

      const userWorkspaces = await api.getWorkspaces();
      setWorkspaces(userWorkspaces);

      const savedWsId = localStorage.getItem('current_workspace_id');
      const active = userWorkspaces.find((w) => w.id === savedWsId) || userWorkspaces[0];

      if (active) {
        setCurrentWorkspace(active);
        localStorage.setItem('current_workspace_id', active.id);
      }
    } catch (err) {
      console.error('Session expired or error loading user:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    localStorage.setItem('token', res.token);
    setUser(res.user);
    setWorkspaces(res.workspaces);

    if (res.workspaces.length > 0) {
      setCurrentWorkspace(res.workspaces[0]);
      localStorage.setItem('current_workspace_id', res.workspaces[0].id);
    }
  };

  const register = async (name: string, email: string, password: string, workspaceName?: string) => {
    const res = await api.register({ name, email, password, workspaceName });
    localStorage.setItem('token', res.token);
    setUser(res.user);
    setWorkspaces([res.defaultWorkspace]);
    setCurrentWorkspace(res.defaultWorkspace);
    localStorage.setItem('current_workspace_id', res.defaultWorkspace.id);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('current_workspace_id');
    setUser(null);
    setWorkspaces([]);
    setCurrentWorkspace(null);
  };

  const switchWorkspace = (workspaceId: string) => {
    const found = workspaces.find((w) => w.id === workspaceId);
    if (found) {
      setCurrentWorkspace(found);
      localStorage.setItem('current_workspace_id', found.id);
      window.location.reload();
    }
  };

  const refreshWorkspace = async () => {
    if (!currentWorkspace) return;
    try {
      const updated = await api.getWorkspace(currentWorkspace.id);
      setCurrentWorkspace(updated);
      const all = await api.getWorkspaces();
      setWorkspaces(all);
    } catch (err) {
      console.error('Failed to refresh workspace:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        currentWorkspace,
        loading,
        login,
        register,
        logout,
        switchWorkspace,
        refreshWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
