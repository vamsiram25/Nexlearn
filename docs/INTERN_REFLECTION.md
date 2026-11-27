# Intern Reflection & Ownership Document

## Multi-Tenant SaaS Project Management Platform (Jira Clone)
**Batch**: Fall 2026  
**Track**: Full-Stack Development

---

### Intern Reflection 1: Backend Architecture & Multi-Tenant Security
- **Role Owned**: Backend Architecture, Multi-Tenant Isolation Strategy, & RBAC
- **Key Components Built**:
  - Express.js TypeScript server structure with error-handling pipeline.
  - Prisma database schemas (PostgreSQL production & SQLite test/dev).
  - `requireTenantContext` middleware enforcing tenant verification on every incoming request.
  - Role-based permissions middleware (`requireRole`) implementing the 4-tier hierarchy (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`).
  - Vitest test suites for multi-tenant isolation and security verification.
- **Key Learnings**:
  - How to balance multi-tenant architecture between shared schemas, separate schemas, and separate databases. Shared schema with `workspace_id` and strict query scoping provides the highest resource efficiency and lowest operational overhead for cloud SaaS.
  - Designing composite indexes in Prisma (`[workspaceId, key]`, `[workspaceId, userId]`) to ensure ultra-fast query performance and avoid cross-tenant index scanning.
  - Implementing idempotent database seeds with bcrypt password hashing and deterministic relations.

---

### Intern Reflection 2: Frontend Engineering & Drag-and-Drop Kanban
- **Role Owned**: React TypeScript Client, Drag-and-Drop Board, & Sprint Planning
- **Key Components Built**:
  - Vite React TypeScript application architecture with Tailwind CSS styling modeled after modern Jira interfaces.
  - Interactive HTML5 Drag-and-Drop Kanban board with column status transitions and real-time visual drag feedback.
  - Backlog and Sprint planning view allowing drag/drop and quick assignment of issues into active and planned iterations.
  - Rich issue modal featuring markdown descriptions, comment streams, file attachment uploads, and priority badges.
  - Responsive top navigation with workspace and project switchers.
- **Key Learnings**:
  - Utilizing fractional ordering (`(prev + next) / 2`) to achieve fluid card repositioning without triggering cascading database updates across hundreds of cards.
  - Optimistic UI updates in React to provide instant visual feedback while asynchronous network calls complete in the background.
  - Structuring reusable TypeScript interfaces shared between frontend view layers and backend REST endpoints.

---

### Intern Reflection 3: Background Worker, Webhooks & Stripe Monetization
- **Role Owned**: Celery-style Background Worker Queue, Webhook Engine, & Stripe Billing
- **Key Components Built**:
  - Asynchronous background worker (`BackgroundWorker`) with exponential retry backoff and task scheduling.
  - Cryptographically secure webhook delivery service using HMAC-SHA256 signatures (`X-Jira-Saas-Signature`) and delivery logging.
  - Stripe Billing integration supporting Free, Pro, and Enterprise tiers with live quota enforcement.
  - Docker containerization (`Dockerfile.server`, `Dockerfile.client`, `docker-compose.yml`) and GitHub Actions CI/CD pipeline.
  - Workspace analytics dashboard computing real-time sprint burndown, velocity, and issue type distributions.
- **Key Learnings**:
  - How asynchronous worker queues decouple heavy operations (email dispatch, PDF export, external webhooks) from critical user HTTP request paths.
  - Designing webhook delivery systems with timeouts and status tracking to prevent slow external consumers from stalling internal services.
  - Implementing plan quota enforcement at the API gateway layer to prevent subscription limit bypasses.
