# Multi-Tenant SaaS Project Management Platform (Jira Clone)

A modern, production-ready, Jira-like B2B SaaS platform where each company gets its own strictly isolated workspace with Kanban boards, agile sprints, custom workflows, signed webhooks, audit logs, and Stripe billing.

![Tech Stack](https://img.shields.io/badge/Stack-React_|_TypeScript_|_Node.js_|_Express_|_Prisma_|_PostgreSQL_|_Vitest_|_Docker-blue)
![Tests](https://img.shields.io/badge/Tests-26_Passing_Vitest_Suites-brightgreen)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Table of Contents
- [Key Features](#key-features)
- [Architecture & Isolation Strategy](#architecture--isolation-strategy)
- [Tech Stack](#tech-stack)
- [Quick Start Guide](#quick-start-guide)
- [Pre-Seeded Demo Accounts](#pre-seeded-demo-accounts)
- [Running Tests](#running-tests)
- [Docker Deployment](#docker-deployment)
- [API Documentation](#api-documentation)
- [Project Documentation](#project-documentation)

---

## Key Features

1. **Enterprise Multi-Tenant Isolation**:
   - Shared schema with `workspace_id` tenant identifier column.
   - Automated tenant verification middleware (`requireTenantContext`) preventing any cross-tenant access.
2. **Interactive Drag-and-Drop Kanban Board**:
   - Smooth HTML5 drag-and-drop card movement across columns.
   - Fractional order calculation (`(prev + next) / 2`) avoiding mass row updates.
   - Filter by Issue Type (Story, Task, Bug, Epic), Priority, and text search.
3. **Agile Sprints & Backlog Planning**:
   - Sprint lifecycle: Planned -> Active -> Completed.
   - Story point estimations and sprint velocity metrics.
   - Automatic rollover of uncompleted issues to the product backlog upon sprint completion.
4. **Custom Workflows & Columns**:
   - Create and reorder custom board stages (e.g. Backlog, To Do, In Progress, Review, QA, Done).
5. **Issue Collaboration & Attachments**:
   - Comments discussion feed with user avatars and timestamps.
   - Multi-part file attachments (up to 10MB) with download links.
6. **Background Worker & Signed Webhooks**:
   - Celery-equivalent asynchronous queue processor with exponential retry backoff.
   - Webhooks with cryptographic HMAC-SHA256 signature verification (`X-Jira-Saas-Signature`) and delivery history.
7. **Stripe Billing & Quota Limits**:
   - Free, Pro ($29/mo), and Enterprise ($99/mo) subscription tiers.
   - Automated quota enforcement on maximum projects and member seats.
   - Stripe checkout sessions and webhook handling.
8. **Security Audit Trail**:
   - Immutable audit logs capturing every status transition, member invitation, role change, and sprint event.

---

## Architecture & Isolation Strategy

```
Client (React + TypeScript)
  │ (HTTP + Bearer JWT + x-workspace-id header)
  ▼
Nginx / Express Gateway
  ▼
[1] JWT Authentication Middleware
  ▼
[2] Tenant Context Middleware (Verifies membership in workspace)
  ▼
[3] RBAC Middleware (OWNER > ADMIN > MEMBER > VIEWER)
  ▼
Controllers (Project, Sprint, Issue, Billing, Webhook)
  ├── Prisma ORM ──> PostgreSQL / SQLite (Strict workspaceId scoping)
  ├── Background Worker ──> Async Job Queue
  └── Webhook Dispatcher ──> HMAC-SHA256 HTTP POST
```

Detailed diagrams and ERD available in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend**: Node.js 20+, Express.js, TypeScript, Multer, Helmet, CORS
- **Database & ORM**: PostgreSQL (Production/Docker), SQLite (Zero-config local dev & tests), Prisma ORM
- **Testing**: Vitest, Supertest
- **Security & Payments**: JWT, bcryptjs, crypto (HMAC-SHA256), Stripe SDK
- **DevOps**: Docker, Docker Compose, GitHub Actions CI/CD

---

## Quick Start Guide

### Prerequisites
- Node.js 20+ and npm installed

### 1. Clone & Install
```bash
git clone <REPO_URL>
cd saas_project

# Install server packages
npm --prefix server install

# Install client packages
npm --prefix client install
```

### 2. Configure Environment
Default `.env` files are pre-configured:
```bash
# In server/.env
PORT=5000
DATABASE_URL="file:./dev.db"
JWT_SECRET=super-secret-jwt-key-jira-saas-2026
CLIENT_URL=http://localhost:5173
```

### 3. Initialize Database & Seed Sample Data
```bash
cd server
npx prisma db push
npx tsx src/prisma/seed.ts
```

### 4. Start Development Servers
Run backend:
```bash
cd server
npm run dev
# Server runs on http://localhost:5000
```

In a separate terminal, run frontend:
```bash
cd client
npm run dev
# Frontend runs on http://localhost:5173
```

Open `http://localhost:5173` in your browser.

---

## Pre-Seeded Demo Accounts

The database comes seeded with 2 isolated tenant organizations and users:

| Email | Password | Organization / Tenant | Role | Plan |
| :--- | :--- | :--- | :--- | :--- |
| `alex@acme.com` | `password123` | **Acme Technologies** | OWNER | **PRO** |
| `sarah@acme.com` | `password123` | **Acme Technologies** | ADMIN | **PRO** |
| `mike@acme.com` | `password123` | **Acme Technologies** | MEMBER | **PRO** |
| `tony@stark.com` | `password123` | **Stark Industries** | OWNER | **ENTERPRISE** |

Log in with `alex@acme.com` to explore the active sprints, Kanban boards, and issues for Acme Technologies. Switch to `tony@stark.com` to verify complete tenant isolation (Stark Industries sees only its own Jarvis AI project).

---

## Running Tests

Execute the 26 automated unit and integration test suites:
```bash
cd server
npm run test
```

### Test Coverage Highlights:
- **Tenant Isolation**: Ensures tenant A cannot read or mutate tenant B resources.
- **RBAC Enforcement**: Validates role hierarchies (Viewer vs Member vs Admin vs Owner).
- **Sprint Lifecycle**: Tests sprint planning, starting, completing, and automatic backlog rollover.
- **Issue Ordering**: Validates drag-and-drop column transitions and position indexing.
- **Quota Limits**: Tests rejection when exceeding Free tier project quotas, and automatic quota lifting after upgrading to Pro.
- **Webhooks & Jobs**: Validates cryptographic HMAC signing and Celery-style background queue processing.

---

## Docker Deployment

To launch the full stack (PostgreSQL + Express Backend + React Frontend + Nginx) with Docker Compose:

```bash
docker-compose up --build
```

- **Frontend App**: `http://localhost:80`
- **Backend API**: `http://localhost:5000/api`
- **PostgreSQL**: `localhost:5432`

---

## API Documentation

Comprehensive REST API reference with request/response schemas is located in:
👉 [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)

---

## Project Documentation

- [System Architecture & Isolation Guide](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API_DOCUMENTATION.md)
- [10-Minute Presentation Slide Deck](docs/PRESENTATION.md)
- [Intern Learning Reflection & Ownership](docs/INTERN_REFLECTION.md)

---

## License
MIT License. Built for Full-Stack SaaS Engineering Specialization.
