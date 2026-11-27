const API_BASE = '/api';

class ApiClient {
  private getHeaders(): HeadersInit {
    const token = localStorage.getItem('token');
    const workspaceId = localStorage.getItem('current_workspace_id');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (workspaceId) {
      headers['x-workspace-id'] = workspaceId;
    }

    return headers;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const isFormData = options.body instanceof FormData;
    const headers = this.getHeaders() as Record<string, string>;

    if (isFormData) {
      delete headers['Content-Type'];
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers as Record<string, string>),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    return data as T;
  }

  // Auth
  register(body: any) {
    return this.request<{ token: string; user: any; defaultWorkspace: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  login(body: any) {
    return this.request<{ token: string; user: any; workspaces: any[] }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  getCurrentUser() {
    return this.request<any>('/auth/me');
  }

  // Workspaces
  getWorkspaces() {
    return this.request<any[]>('/workspaces');
  }

  createWorkspace(name: string) {
    return this.request<any>('/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  getWorkspace(workspaceId: string) {
    return this.request<any>(`/workspaces/${workspaceId}`);
  }

  inviteMember(workspaceId: string, email: string, role: string) {
    return this.request<any>(`/workspaces/${workspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    });
  }

  updateMemberRole(workspaceId: string, userId: string, role: string) {
    return this.request<any>(`/workspaces/${workspaceId}/members/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  removeMember(workspaceId: string, userId: string) {
    return this.request<any>(`/workspaces/${workspaceId}/members/${userId}`, {
      method: 'DELETE',
    });
  }

  // Projects
  getProjects() {
    return this.request<any[]>('/projects');
  }

  createProject(body: { name: string; key: string; description?: string }) {
    return this.request<any>('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  getProject(id: string) {
    return this.request<any>(`/projects/${id}`);
  }

  // Boards
  getBoards(projectId?: string) {
    const q = projectId ? `?projectId=${projectId}` : '';
    return this.request<any[]>(`/boards${q}`);
  }

  getBoard(id: string) {
    return this.request<{ board: any; issues: any[] }>(`/boards/${id}`);
  }

  updateBoardWorkflow(id: string, columns: any[]) {
    return this.request<any>(`/boards/${id}/workflow`, {
      method: 'PATCH',
      body: JSON.stringify({ columns }),
    });
  }

  // Sprints
  getSprints(projectId?: string) {
    const q = projectId ? `?projectId=${projectId}` : '';
    return this.request<any[]>(`/sprints${q}`);
  }

  createSprint(body: { projectId: string; name: string; goal?: string; startDate?: string; endDate?: string }) {
    return this.request<any>('/sprints', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  startSprint(id: string, body?: any) {
    return this.request<any>(`/sprints/${id}/start`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  }

  completeSprint(id: string) {
    return this.request<any>(`/sprints/${id}/complete`, {
      method: 'POST',
    });
  }

  // Issues
  getIssues(params: Record<string, any> = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        searchParams.append(k, String(v));
      }
    });
    const qs = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return this.request<any[]>(`/issues${qs}`);
  }

  getIssue(id: string) {
    return this.request<any>(`/issues/${id}`);
  }

  createIssue(body: any) {
    return this.request<any>('/issues', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  updateIssue(id: string, body: any) {
    return this.request<any>(`/issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  deleteIssue(id: string) {
    return this.request<any>(`/issues/${id}`, {
      method: 'DELETE',
    });
  }

  addComment(issueId: string, content: string) {
    return this.request<any>(`/issues/${issueId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  uploadAttachment(issueId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.request<any>(`/issues/${issueId}/attachments`, {
      method: 'POST',
      body: formData,
    });
  }

  // Webhooks
  getWebhooks() {
    return this.request<any[]>('/webhooks');
  }

  createWebhook(body: { url: string; events?: string }) {
    return this.request<any>('/webhooks', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  testWebhook(id: string) {
    return this.request<any>(`/webhooks/${id}/test`, {
      method: 'POST',
    });
  }

  getWebhookDeliveries(id: string) {
    return this.request<any[]>(`/webhooks/${id}/deliveries`);
  }

  deleteWebhook(id: string) {
    return this.request<any>(`/webhooks/${id}`, {
      method: 'DELETE',
    });
  }

  // Billing
  getBillingInfo() {
    return this.request<any>('/billing');
  }

  createCheckout(plan: 'PRO' | 'ENTERPRISE') {
    return this.request<any>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  }

  // Audit Logs & Analytics
  getAuditLogs(params: { entityType?: string; page?: number; limit?: number } = {}) {
    const searchParams = new URLSearchParams();
    if (params.entityType) searchParams.append('entityType', params.entityType);
    if (params.page) searchParams.append('page', String(params.page));
    if (params.limit) searchParams.append('limit', String(params.limit));
    const qs = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return this.request<any>(`/audit-logs${qs}`);
  }

  getAnalytics(projectId?: string) {
    const q = projectId ? `?projectId=${projectId}` : '';
    return this.request<any>(`/analytics${q}`);
  }
}

export const api = new ApiClient();
