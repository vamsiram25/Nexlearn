import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';

describe('Sprints & Drag-and-Drop Issue Lifecycle API', () => {
  let token: string;
  let workspaceId: string;
  let projectId: string;
  let sprintId: string;
  let issueId: string;

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@acme.com', password: 'password123' });
    token = loginRes.body.token;
    workspaceId = loginRes.body.workspaces[0].id;

    const projRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);
    const coreProject = projRes.body.find((p: any) => p.key === 'CORE') || projRes.body[0];
    projectId = coreProject.id;
  });

  it('should create a new planned sprint', async () => {
    const res = await request(app)
      .post('/api/sprints')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({
        projectId,
        name: 'Test Automation Sprint',
        goal: 'Validate automated issue state transitions',
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test Automation Sprint');
    expect(res.body.status).toBe('PLANNED');
    sprintId = res.body.id;
  });

  it('should create an issue inside the planned sprint', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({
        projectId,
        sprintId,
        title: 'Perform drag and drop test',
        description: 'Move card across columns',
        type: 'STORY',
        status: 'TODO',
        priority: 'HIGH',
        storyPoints: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Perform drag and drop test');
    expect(res.body.key).toMatch(/^[A-Z]+-\d+$/);
    issueId = res.body.id;
  });

  it('should start the sprint', async () => {
    const res = await request(app)
      .post(`/api/sprints/${sprintId}/start`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ACTIVE');
  });

  it('should simulate drag-and-drop column transition from TODO to IN_PROGRESS and IN_REVIEW', async () => {
    // 1. Move to IN_PROGRESS
    const moveRes1 = await request(app)
      .patch(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'IN_PROGRESS', order: 10.5 });

    expect(moveRes1.status).toBe(200);
    expect(moveRes1.body.status).toBe('IN_PROGRESS');
    expect(moveRes1.body.order).toBe(10.5);

    // 2. Move to IN_REVIEW
    const moveRes2 = await request(app)
      .patch(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'IN_REVIEW' });

    expect(moveRes2.status).toBe(200);
    expect(moveRes2.body.status).toBe('IN_REVIEW');
  });

  it('should post a comment on the issue and retrieve audit log', async () => {
    const commentRes = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ content: 'Code review completed with 100% test coverage.' });

    expect(commentRes.status).toBe(201);
    expect(commentRes.body.content).toBe('Code review completed with 100% test coverage.');

    // Verify audit logs recorded status transition
    const auditRes = await request(app)
      .get(`/api/audit-logs?entityType=ISSUE&entityId=${issueId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(auditRes.status).toBe(200);
    expect(auditRes.body.logs.length).toBeGreaterThan(0);
  });

  it('should complete sprint and roll back unfinished issues to BACKLOG', async () => {
    const res = await request(app)
      .post(`/api/sprints/${sprintId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.sprint.status).toBe('COMPLETED');
    expect(res.body.rolledBackCount).toBeGreaterThanOrEqual(1);

    // Verify issue was rolled back to BACKLOG
    const issueRes = await request(app)
      .get(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(issueRes.body.status).toBe('BACKLOG');
    expect(issueRes.body.sprintId).toBeNull();
  });
});
