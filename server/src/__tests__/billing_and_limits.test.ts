import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';
import { prisma } from '../prisma/prisma.js';

describe('Stripe Billing & Subscription Plan Limits', () => {
  let token: string;
  let workspaceId: string;

  beforeAll(async () => {
    // Create fresh workspace on FREE tier with limit 3 projects
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Billing Tester',
        email: `billing_test_${Date.now()}@example.com`,
        password: 'password123',
        workspaceName: 'Billing Test Workspace',
      });
    token = regRes.body.token;
    workspaceId = regRes.body.defaultWorkspace.id;
  });

  it('should read current subscription status and plan limits', async () => {
    const res = await request(app)
      .get('/api/billing')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.plan).toBe('FREE');
    expect(res.body.usage.projects.max).toBe(3);
    expect(res.body.usage.members.max).toBe(5);
  });

  it('should enforce maximum project limit on FREE tier (rejecting when exceeding 3)', async () => {
    // 1 project was created on register. Create 2 more to reach max (3).
    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ name: 'Project 2', key: 'P2' });

    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ name: 'Project 3', key: 'P3' });

    // Attempt to create 4th project (must be rejected with 403)
    const fourthRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ name: 'Project 4', key: 'P4' });

    expect(fourthRes.status).toBe(403);
    expect(fourthRes.body.error).toContain('Plan limit reached');
  });

  it('should simulate upgrading plan to PRO via checkout endpoint and increase limits to 20', async () => {
    const res = await request(app)
      .post('/api/billing/checkout')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ plan: 'PRO' });

    expect(res.status).toBe(200);

    // Verify workspace was upgraded to PRO
    const billingRes = await request(app)
      .get('/api/billing')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(billingRes.body.plan).toBe('PRO');
    expect(billingRes.body.usage.projects.max).toBe(20);
    expect(billingRes.body.usage.members.max).toBe(50);
  });

  it('should now allow creating the 4th project under PRO tier', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({ name: 'Project 4', key: 'P4' });

    expect(res.status).toBe(201);
    expect(res.body.key).toBe('P4');
  });
});
