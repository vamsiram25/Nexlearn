# Multi-Tenant SaaS Project Management Platform Architecture

## 1. System Overview

This Jira-like SaaS platform enables multiple organizations (tenants) to manage agile projects, boards, sprints, and issues within strictly isolated workspaces while sharing unified scalable infrastructure.

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend Layer (React + TypeScript + Vite)"]
        UI["React SPA & Tailwind CSS"]
        DND["HTML5 Drag-and-Drop Kanban"]
        AuthContext["Auth Context & Tenant Switcher"]
        APIClient["API Client (JWT + x-workspace-id header)"]
    end

    subgraph GatewayLayer["Reverse Proxy & Routing"]
        NGINX["Nginx / Express Gateway"]
        Security["Helmet & CORS & RateLimiter"]
    end

    subgraph BackendLayer["Application Server (Express + Node.js)"]
        AuthMid["JWT Authentication Middleware"]
        TenantMid["Tenant Isolation Middleware (workspace_id check)"]
        RBAC["RBAC Middleware (Owner, Admin, Member, Viewer)"]
        Controllers["Controllers (Projects, Sprints, Issues, Billing)"]
        Worker["Background Worker Queue (Celery Architecture)"]
        StripeService["Stripe Billing & Quota Manager"]
        WebhookDispatcher["Webhook HMAC-SHA256 Dispatcher"]
    end

    subgraph DataLayer["Storage Layer"]
        Prisma["Prisma ORM"]
        Postgres[("PostgreSQL Multi-Tenant DB")]
        Uploads[("Attachment File Storage")]
    end

    UI --> APIClient
    APIClient -->|HTTP / REST + JWT| GatewayLayer
    GatewayLayer --> Security
    Security --> AuthMid
    AuthMid --> TenantMid
    TenantMid --> RBAC
    RBAC --> Controllers
    Controllers --> Prisma
    Prisma --> Postgres
    Controllers --> Worker
    Worker --> WebhookDispatcher
    Controllers --> StripeService
```

---

## 2. Multi-Tenant Isolation Strategy

We implemented a **Shared Schema with `workspace_id` Tenant Column** isolation pattern with **Database & Application-Level Guardrails**:

1. **Strict Foreign Key Isolation**:
   - Every tenant-scoped entity (`Project`, `Board`, `Sprint`, `Issue`, `Comment`, `Attachment`, `AuditLog`, `Webhook`) contains a required `workspaceId` column indexed for fast partition queries.
   - Foreign key cascading deletes ensure that when a workspace is offboarded, all child resources are cleaned up cleanly.

2. **Automated Tenant Middleware (`requireTenantContext`)**:
   - Every incoming authenticated request must supply a tenant context via `x-workspace-id` HTTP header (or path parameter).
   - The middleware verifies that `userId` is an active member of `workspaceId` in the `WorkspaceMember` join table.
   - If no membership exists, the request is immediately rejected with `403 Forbidden` (`Tenant access denied`).
   - The verified `workspaceId` and user role (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`) are injected into the strongly-typed `AuthenticatedRequest` object.

3. **Query-Level Scoping**:
   - Controllers never perform un-scoped queries (e.g. `prisma.issue.findMany({ where: { workspaceId: req.workspaceId } })`).
   - Even if a tenant guesses another workspace's project or issue UUID, queries return 404 or empty sets because `workspaceId` is always part of the `where` filter.

---

## 3. Database Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    WORKSPACE ||--o{ WORKSPACE_MEMBER : has
    USER ||--o{ WORKSPACE_MEMBER : belongs_to
    WORKSPACE ||--o{ PROJECT : contains
    PROJECT ||--o{ BOARD : has
    PROJECT ||--o{ SPRINT : plans
    PROJECT ||--o{ ISSUE : tracks
    BOARD ||--o{ ISSUE : displays
    SPRINT ||--o{ ISSUE : assigns
    ISSUE ||--o{ COMMENT : has
    ISSUE ||--o{ ATTACHMENT : stores
    WORKSPACE ||--o{ AUDIT_LOG : records
    WORKSPACE ||--o{ WEBHOOK : triggers
    WEBHOOK ||--o{ WEBHOOK_DELIVERY : executes
    WORKSPACE ||--o{ BACKGROUND_JOB : enqueues

    WORKSPACE {
        string id PK
        string name
        string slug UK
        string plan
        string stripeCustomerId
        string stripeSubscriptionId
        int maxProjects
        int maxMembers
    }

    USER {
        string id PK
        string email UK
        string passwordHash
        string name
    }

    WORKSPACE_MEMBER {
        string id PK
        string workspaceId FK
        string userId FK
        string role
    }

    PROJECT {
        string id PK
        string workspaceId FK
        string name
        string key
    }

    BOARD {
        string id PK
        string workspaceId FK
        string projectId FK
        string name
        string columns
    }

    SPRINT {
        string id PK
        string workspaceId FK
        string projectId FK
        string name
        string status
        date startDate
        date endDate
    }

    ISSUE {
        string id PK
        string workspaceId FK
        string projectId FK
        string sprintId FK
        string key
        string title
        string type
        string status
        string priority
        float order
    }
```

---

## 4. Role-Based Access Control (RBAC) Matrix

| Feature / Action | VIEWER | MEMBER | ADMIN | OWNER |
| :--- | :---: | :---: | :---: | :---: |
| View Projects, Boards, Issues, Sprints | ✅ | ✅ | ✅ | ✅ |
| Post Comments on Issues | ✅ | ✅ | ✅ | ✅ |
| Create / Edit / Delete Issues | ❌ | ✅ | ✅ | ✅ |
| Drag & Drop Status Transition | ❌ | ✅ | ✅ | ✅ |
| Create & Start Sprints | ❌ | ✅ | ✅ | ✅ |
| Upload Attachments | ❌ | ✅ | ✅ | ✅ |
| Create Projects & Boards | ❌ | ❌ | ✅ | ✅ |
| Customize Workflow Columns | ❌ | ❌ | ✅ | ✅ |
| Invite & Manage Team Members | ❌ | ❌ | ✅ | ✅ |
| Configure Webhooks & View Delivery Logs | ❌ | ❌ | ✅ | ✅ |
| View Security Audit Trail | ❌ | ❌ | ✅ | ✅ |
| Manage Stripe Billing & Subscription Upgrades | ❌ | ❌ | ❌ | ✅ |

---

## 5. Drag-and-Drop & Custom Workflow Lifecycle

```mermaid
stateDiagram-v2
    [*] --> BACKLOG: Created in Backlog
    BACKLOG --> TODO: Assigned to Sprint
    TODO --> IN_PROGRESS: Dragged into Progress
    IN_PROGRESS --> IN_REVIEW: Dragged for Code Review
    IN_REVIEW --> DONE: Dragged to Completed
    IN_REVIEW --> IN_PROGRESS: Changes Requested
    DONE --> [*]: Sprint Completed
    IN_PROGRESS --> BACKLOG: Sprint Ended (Rolled Back)
```

- Card reordering uses a floating point `order` index (`order: 1.0, 2.0, 2.5`). When moving between cards, the index is recalculated as `(prev.order + next.order) / 2`, eliminating the need to update hundreds of sibling rows on every drag.

---

## 6. Asynchronous Background Jobs & Webhooks Architecture

To emulate Celery-like asynchronous worker architectures in Node.js:
- Heavy actions (e.g. sending notifications, generating sprint completion reports, and dispatching webhooks) do not block the HTTP request/response cycle.
- Events are persisted to the `BackgroundJob` table with status `PENDING`.
- An autonomous `BackgroundWorker` polls for pending tasks, invokes handlers with exponential backoff and retry tracking, and updates completion status.
- Webhook payloads are hashed with HMAC-SHA256 signatures (`X-Jira-Saas-Signature`) using the webhook secret, guaranteeing delivery integrity to external subscribers.
