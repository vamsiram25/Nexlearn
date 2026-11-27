import bcrypt from 'bcryptjs';
import { prisma } from './prisma.js';

async function main() {
  console.log('🌱 Starting comprehensive database seed for Multi-Tenant Jira SaaS...');

  // Clean old records
  await prisma.auditLog.deleteMany();
  await prisma.webhookDelivery.deleteMany();
  await prisma.webhook.deleteMany();
  await prisma.backgroundJob.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.issue.deleteMany();
  await prisma.sprint.deleteMany();
  await prisma.board.deleteMany();
  await prisma.project.deleteMany();
  await prisma.workspaceMember.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Users
  const userAlex = await prisma.user.create({
    data: {
      name: 'Alex Turner',
      email: 'alex@acme.com',
      passwordHash,
    },
  });

  const userSarah = await prisma.user.create({
    data: {
      name: 'Sarah Connor',
      email: 'sarah@acme.com',
      passwordHash,
    },
  });

  const userMike = await prisma.user.create({
    data: {
      name: 'Mike Ross',
      email: 'mike@acme.com',
      passwordHash,
    },
  });

  const userTony = await prisma.user.create({
    data: {
      name: 'Tony Stark',
      email: 'tony@stark.com',
      passwordHash,
    },
  });

  console.log('✓ Created 4 seed users (password: password123)');

  // 2. Create Workspace 1: Acme Corp (PRO Plan)
  const wsAcme = await prisma.workspace.create({
    data: {
      name: 'Acme Technologies',
      slug: 'acme-tech',
      plan: 'PRO',
      maxProjects: 20,
      maxMembers: 50,
      members: {
        create: [
          { userId: userAlex.id, role: 'OWNER' },
          { userId: userSarah.id, role: 'ADMIN' },
          { userId: userMike.id, role: 'MEMBER' },
        ],
      },
    },
  });

  // 3. Create Workspace 2: Stark Industries (ENTERPRISE Plan)
  const wsStark = await prisma.workspace.create({
    data: {
      name: 'Stark Industries',
      slug: 'stark-industries',
      plan: 'ENTERPRISE',
      maxProjects: -1,
      maxMembers: -1,
      members: {
        create: [
          { userId: userTony.id, role: 'OWNER' },
        ],
      },
    },
  });

  console.log('✓ Created 2 isolated multi-tenant workspaces: Acme Technologies (PRO), Stark Industries (ENTERPRISE)');

  // 4. Projects in Acme
  const projCore = await prisma.project.create({
    data: {
      workspaceId: wsAcme.id,
      name: 'Cloud Core Platform',
      key: 'CORE',
      description: 'Distributed backend infrastructure, multi-tenant isolation, and event bus',
      leadId: userAlex.id,
    },
  });

  const projMobile = await prisma.project.create({
    data: {
      workspaceId: wsAcme.id,
      name: 'Mobile iOS & Android',
      key: 'MOB',
      description: 'Native mobile client apps with offline synchronization',
      leadId: userSarah.id,
    },
  });

  // Project in Stark
  const projJarvis = await prisma.project.create({
    data: {
      workspaceId: wsStark.id,
      name: 'Jarvis AI Assistant',
      key: 'JARVIS',
      description: 'Autonomous neural reasoning and defense system orchestration',
      leadId: userTony.id,
    },
  });

  // 5. Boards
  const boardCore = await prisma.board.create({
    data: {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      name: 'CORE Kanban Flow',
      type: 'KANBAN',
      columns: JSON.stringify([
        { id: 'backlog', name: 'Backlog' },
        { id: 'todo', name: 'To Do' },
        { id: 'in_progress', name: 'In Progress' },
        { id: 'in_review', name: 'In Review' },
        { id: 'done', name: 'Done' },
      ]),
    },
  });

  // 6. Sprints in Acme
  const sprint1 = await prisma.sprint.create({
    data: {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      name: 'Sprint 1 - Foundation & Auth',
      goal: 'Deliver multi-tenant data layer, Stripe test billing, and initial Kanban drag-and-drop',
      status: 'ACTIVE',
      startDate: new Date(),
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  const sprint2 = await prisma.sprint.create({
    data: {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      name: 'Sprint 2 - Webhooks & Performance',
      goal: 'Automate webhook delivery with Celery-like worker queue and high-throughput indexes',
      status: 'PLANNED',
    },
  });

  // 7. Seed realistic Issues
  const seedIssues = [
    {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      sprintId: sprint1.id,
      boardId: boardCore.id,
      key: 'CORE-1',
      title: 'Architect multi-tenant schema with workspace_id isolation',
      description: 'Enforce tenant isolation on every database query using Prisma and custom Express middleware.',
      type: 'STORY',
      status: 'DONE',
      priority: 'HIGH',
      storyPoints: 5,
      order: 1.0,
      reporterId: userAlex.id,
      assigneeId: userAlex.id,
    },
    {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      sprintId: sprint1.id,
      boardId: boardCore.id,
      key: 'CORE-2',
      title: 'Implement drag-and-drop Kanban board columns and card reordering',
      description: 'Create interactive HTML5 / React drag and drop board with real-time optimistic status updates.',
      type: 'STORY',
      status: 'IN_PROGRESS',
      priority: 'URGENT',
      storyPoints: 8,
      order: 2.0,
      reporterId: userAlex.id,
      assigneeId: userSarah.id,
    },
    {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      sprintId: sprint1.id,
      boardId: boardCore.id,
      key: 'CORE-3',
      title: 'Integrate Stripe Billing in test mode for subscription plans & limits',
      description: 'Support FREE, PRO, and ENTERPRISE tiers. Enforce maximum projects and seats limits per tier.',
      type: 'TASK',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      storyPoints: 5,
      order: 3.0,
      reporterId: userSarah.id,
      assigneeId: userMike.id,
    },
    {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      sprintId: sprint1.id,
      boardId: boardCore.id,
      key: 'CORE-4',
      title: 'Fix issue key generation race condition under high concurrency',
      description: 'Atomic increment of issue keys per project to prevent duplicate key collisions.',
      type: 'BUG',
      status: 'TODO',
      priority: 'MEDIUM',
      storyPoints: 3,
      order: 4.0,
      reporterId: userMike.id,
      assigneeId: userAlex.id,
    },
    {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      sprintId: null, // In Backlog
      boardId: boardCore.id,
      key: 'CORE-5',
      title: 'Build automated webhook delivery engine with exponential retry',
      description: 'Dispatch signed HMAC-SHA256 payloads on issue and sprint lifecycle events.',
      type: 'STORY',
      status: 'BACKLOG',
      priority: 'MEDIUM',
      storyPoints: 5,
      order: 5.0,
      reporterId: userAlex.id,
      assigneeId: null,
    },
    {
      workspaceId: wsAcme.id,
      projectId: projCore.id,
      sprintId: null, // In Backlog
      boardId: boardCore.id,
      key: 'CORE-6',
      title: 'Export sprint burndown chart and velocity reports to PDF/CSV',
      description: 'Background worker job that computes completion rate and generates downloadable analytics reports.',
      type: 'TASK',
      status: 'BACKLOG',
      priority: 'LOW',
      storyPoints: 3,
      order: 6.0,
      reporterId: userSarah.id,
      assigneeId: null,
    },
  ];

  for (const issueData of seedIssues) {
    const issue = await prisma.issue.create({ data: issueData });

    // Add comments
    await prisma.comment.create({
      data: {
        workspaceId: wsAcme.id,
        issueId: issue.id,
        userId: userSarah.id,
        content: `Great work on ${issue.key}! Let's make sure test coverage is above 90%.`,
      },
    });

    // Add audit log
    await prisma.auditLog.create({
      data: {
        workspaceId: wsAcme.id,
        userId: userAlex.id,
        action: 'ISSUE_CREATED',
        entityType: 'ISSUE',
        entityId: issue.id,
        details: JSON.stringify({ key: issue.key, title: issue.title, priority: issue.priority }),
      },
    });
  }

  // 8. Seed Webhook in Acme
  await prisma.webhook.create({
    data: {
      workspaceId: wsAcme.id,
      url: 'https://webhook.site/sample-jira-receiver',
      secret: 'whsec_demo_secret_key_12345',
      events: 'issue.created,issue.updated,sprint.started,sprint.completed',
      isActive: true,
    },
  });

  console.log('✓ Seeded issues, comments, audit logs, and webhooks!');
  console.log('🎉 Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
