import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';
import { prisma } from '../prisma/prisma.js';

describe('Multi-Tenant Data Isolation Strategy', () => {
  let tokenAcme: string;
  let workspaceAcmeId: string;
  let tokenStark: string;
  let workspaceStarkId: string;
  let acmeProjectId: string;

  beforeAll(async () => {
    // Login Acme Owner
    const resAcme = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@acme.com', password: 'password123' });
    tokenAcme = resAcme.body.token;
    workspaceAcmeId = resAcme.body.workspaces[0].id;

    // Login Stark Owner
    const resStark = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tony@stark.com', password: 'password123' });
    tokenStark = resStark.body.token;
    workspaceStarkId = resStark.body.workspaces[0].id;

    // Get Acme Project with key CORE
    const projRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${tokenAcme}`)
      .set('x-workspace-id', workspaceAcmeId);
    const coreProject = projRes.body.find((p: any) => p.key === 'CORE') || projRes.body[0];
    acmeProjectId = coreProject.id;
  });

  it('should prevent Tony Stark from reading Acme Corp projects when using Acme workspace ID', async () => {
    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${tokenStark}`) // Stark user
      .set('x-workspace-id', workspaceAcmeId);       // Attempting to access Acme workspace

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Tenant access denied');
  });

  it('should prevent Stark tenant from reading issues from Acme projects', async () => {
    const res = await request(app)
      .get(`/api/issues?projectId=${acmeProjectId}`)
      .set('Authorization', `Bearer ${tokenStark}`)
      .set('x-workspace-id', workspaceStarkId); // In Stark workspace, requesting Acme's projectId

    expect(res.status).toBe(200);
    // Should return 0 issues because issues are strictly filtered by workspaceId
    expect(res.body).toEqual([]);
  });

  it('should allow Acme user to read Acme issues within their own tenant', async () => {
    const res = await request(app)
      .get(`/api/issues?projectId=${acmeProjectId}`)
      .set('Authorization', `Bearer ${tokenAcme}`)
      .set('x-workspace-id', workspaceAcmeId);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    // Every issue returned must match Acme workspaceId
    res.body.forEach((issue: any) => {
      expect(issue.workspaceId).toBe(workspaceAcmeId);
    });
  });

  it('should reject requests without tenant context header', async () => {
    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${tokenAcme}`);
      // Missing x-workspace-id

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Missing tenant context');
  });
});
