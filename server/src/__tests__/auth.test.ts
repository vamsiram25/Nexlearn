import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';
import { prisma } from '../prisma/prisma.js';

describe('Auth & User Registration API', () => {
  const testEmail = `test_auth_${Date.now()}@example.com`;

  afterAll(async () => {
    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    if (user) {
      await prisma.workspaceMember.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it('should register a new user and create their default workspace with OWNER role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Tester Auth',
        email: testEmail,
        password: 'securePassword123!',
        workspaceName: 'Tester HQ',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('email', testEmail);
    expect(res.body.defaultWorkspace).toHaveProperty('name', 'Tester HQ');
    expect(res.body.defaultWorkspace.plan).toBe('FREE');
  });

  it('should fail registration with duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate Tester',
        email: testEmail,
        password: 'securePassword123!',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('already exists');
  });

  it('should login an existing user and return workspaces and valid JWT token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'securePassword123!',
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(testEmail);
    expect(Array.isArray(res.body.workspaces)).toBe(true);
    expect(res.body.workspaces.length).toBeGreaterThan(0);
    expect(res.body.workspaces[0].role).toBe('OWNER');
  });

  it('should reject login with incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'wrongPassword999',
      });

    expect(res.status).toBe(401);
  });
});
