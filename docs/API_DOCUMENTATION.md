# Multi-Tenant SaaS Platform REST API Reference

Base URL: `/api`  
Authentication: Bearer Token (`Authorization: Bearer <JWT_TOKEN>`)  
Tenant Header: Required for all tenant endpoints (`x-workspace-id: <WORKSPACE_ID>`)

---

## 1. Authentication Endpoints

### Register User & Workspace
- **POST** `/auth/register`
- **Body**:
  ```json
  {
    "name": "Alex Turner",
    "email": "alex@acme.com",
    "password": "password123",
    "workspaceName": "Acme Technologies"
  }
  ```
- **Response** `201 Created`:
  ```json
  {
    "token": "eyJhbGciOi...",
    "user": { "id": "...", "name": "Alex Turner", "email": "alex@acme.com" },
    "defaultWorkspace": { "id": "...", "name": "Acme Technologies", "plan": "FREE" }
  }
  ```

### Login
- **POST** `/auth/login`
- **Body**: `{ "email": "alex@acme.com", "password": "password123" }`
- **Response** `200 OK`: Returns JWT token and accessible workspaces with roles.

### Current User Profile
- **GET** `/auth/me`
- **Headers**: `Authorization: Bearer <TOKEN>`

---

## 2. Workspace & Team Management

### List User Workspaces
- **GET** `/workspaces`

### Create New Workspace
- **POST** `/workspaces`
- **Body**: `{ "name": "Stark Industries" }`

### Get Workspace Details
- **GET** `/workspaces/:workspaceId`

### Invite Member (Admin+)
- **POST** `/workspaces/:workspaceId/members`
- **Body**: `{ "email": "sarah@acme.com", "role": "MEMBER" }`
- **Response**: `201 Created` (Enforces subscription plan seat limits)

### Update Member Role (Admin+)
- **PATCH** `/workspaces/:workspaceId/members/:userId`
- **Body**: `{ "role": "ADMIN" }`

### Remove Member (Admin+)
- **DELETE** `/workspaces/:workspaceId/members/:userId`

---

## 3. Projects & Boards

### List Projects
- **GET** `/projects`

### Create Project (Admin+)
- **POST** `/projects`
- **Body**:
  ```json
  {
    "name": "Cloud Core Platform",
    "key": "CORE",
    "description": "Backend services"
  }
  ```

### Get Project Details
- **GET** `/projects/:id`

### List Boards
- **GET** `/boards?projectId=<PROJECT_ID>`

### Update Board Custom Workflow (Admin+)
- **PATCH** `/boards/:id/workflow`
- **Body**:
  ```json
  {
    "columns": [
      { "id": "backlog", "name": "Backlog" },
      { "id": "todo", "name": "To Do" },
      { "id": "in_progress", "name": "In Progress" },
      { "id": "qa", "name": "QA Testing" },
      { "id": "done", "name": "Done" }
    ]
  }
  ```

---

## 4. Sprints & Agile Planning

### List Sprints
- **GET** `/sprints?projectId=<PROJECT_ID>`

### Create Sprint (Member+)
- **POST** `/sprints`
- **Body**:
  ```json
  {
    "projectId": "...",
    "name": "Sprint 1",
    "goal": "Core MVP",
    "startDate": "2026-11-01T00:00:00.000Z",
    "endDate": "2026-11-15T00:00:00.000Z"
  }
  ```

### Start Sprint (Member+)
- **POST** `/sprints/:id/start`

### Complete Sprint (Member+)
- **POST** `/sprints/:id/complete`
- **Description**: Marks sprint as completed and automatically rolls all unfinished issues back to the product backlog.

---

## 5. Issues, Comments & Attachments

### List / Search Issues
- **GET** `/issues?projectId=...&sprintId=...&status=...&priority=...&search=...`

### Create Issue (Member+)
- **POST** `/issues`
- **Body**:
  ```json
  {
    "projectId": "...",
    "sprintId": "...",
    "title": "Build Drag and drop board",
    "description": "Acceptance criteria...",
    "type": "STORY",
    "status": "TODO",
    "priority": "HIGH",
    "storyPoints": 5
  }
  ```

### Update Issue / Move Column (Member+)
- **PATCH** `/issues/:id`
- **Body**: `{ "status": "IN_PROGRESS", "order": 3.5 }`

### Add Comment (Viewer+)
- **POST** `/issues/:id/comments`
- **Body**: `{ "content": "Reviewed and approved!" }`

### Upload Attachment (Member+)
- **POST** `/issues/:id/attachments`
- **Content-Type**: `multipart/form-data`
- **Form Field**: `file` (Max 10MB)

---

## 6. Webhooks & Integrations

### List Webhooks (Admin+)
- **GET** `/webhooks`

### Register Webhook (Admin+)
- **POST** `/webhooks`
- **Body**:
  ```json
  {
    "url": "https://company.com/webhook",
    "events": "issue.created,issue.updated,sprint.started,sprint.completed"
  }
  ```

### Test Webhook Ping (Admin+)
- **POST** `/webhooks/:id/test`

### Get Delivery Logs (Admin+)
- **GET** `/webhooks/:id/deliveries`

---

## 7. Stripe Billing & Usage Limits

### Get Subscription Info & Quotas
- **GET** `/billing`
- **Response**:
  ```json
  {
    "plan": "FREE",
    "status": "ACTIVE",
    "usage": {
      "projects": { "current": 2, "max": 3, "unlimited": false },
      "members": { "current": 3, "max": 5, "unlimited": false }
    }
  }
  ```

### Create Checkout Session (Owner)
- **POST** `/billing/checkout`
- **Body**: `{ "plan": "PRO" }`

### Stripe Webhook Listener
- **POST** `/billing/webhook`

---

## 8. Audit Trail & Analytics

### List Security Audit Logs (Admin+)
- **GET** `/audit-logs?entityType=ISSUE&limit=50&page=1`

### Workspace Analytics & Velocity
- **GET** `/analytics?projectId=...`
