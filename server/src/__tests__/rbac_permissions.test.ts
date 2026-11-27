import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';

describe('Role-Based Access Control (RBAC)', () => {
  let tokenOwner: string;
  let tokenMember: string;
  let workspaceId: string;

  beforeAll(async () => {
    // Alex is OWNER
    const resOwner = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@acme.com', password: 'password123' });
    tokenOwner = resOwner.body.token;
    workspaceId = resOwner.body.workspaces[0].id;

    // Mike is MEMBER
    const resMember = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mike@acme.com', password: 'password123' });
    tokenMember = resMember.body.token;
  });

  it('should allow OWNER to invite new members', async () => {
    const res = await request(app)
      .post(`/api/workspaces/${workspaceId}/members`)
      .set('Authorization', `Bearer ${tokenOwner}`)
      .set('x-workspace-id', workspaceId)
      .send({
        email: `new_member_${Date.now()}@acme.com`,
        role: 'MEMBER',
      });

    expect(res.status).toBe(201);
    expect(res.body.role).toBe('MEMBER');
  });

  it('should block normal MEMBER from inviting other members (ADMIN+ required)', async () => {
    const res = await request(app)
      .post(`/api/workspaces/${workspaceId}/members`)
      .set('Authorization', `Bearer ${tokenMember}`)
      .set('x-workspace-id', workspaceId)
      .send({
        email: 'blocked_invite@acme.com',
        role: 'MEMBER',
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Permission denied');
  });

  it('should block normal MEMBER from creating webhooks (ADMIN+ required)', async () => {
    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${tokenMember}`)
      .set('x-workspace-id', workspaceId)
      .send({
        url: 'https://evil-webhook.com',
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Permission denied');
  });

  it('should allow normal MEMBER to create issues', async () => {
    const projRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${tokenMember}`)
      .set('x-workspace-id', workspaceId);
    const projectId = projRes.body[0].id;

    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenMember}`)
      .set('x-workspace-id', workspaceId)
      .send({
        projectId,
        title: 'Task created by normal member',
        type: 'TASK',
        priority: 'MEDIUM',
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Task created by normal member');
  });
});
