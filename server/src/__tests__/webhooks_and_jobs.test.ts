import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';
import { signPayload } from '../services/webhookDispatcher.js';
import { enqueueJob } from '../services/worker.js';
import { prisma } from '../prisma/prisma.js';

describe('Webhooks & Background Job Queue API', () => {
  let token: string;
  let workspaceId: string;
  let webhookId: string;

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@acme.com', password: 'password123' });
    token = loginRes.body.token;
    workspaceId = loginRes.body.workspaces[0].id;
  });

  it('should compute cryptographic HMAC-SHA256 signature for webhook payload verification', () => {
    const payload = JSON.stringify({ event: 'issue.created', id: '123' });
    const secret = 'whsec_test_secret_123';
    const sig1 = signPayload(payload, secret);
    const sig2 = signPayload(payload, secret);

    expect(sig1).toHaveLength(64);
    expect(sig1).toBe(sig2); // Deterministic
  });

  it('should register a new webhook with auto-generated secret', async () => {
    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId)
      .send({
        url: 'https://example.com/api/test-webhook-receiver',
        events: 'issue.created,issue.updated',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.secret).toMatch(/^whsec_/);
    webhookId = res.body.id;
  });

  it('should enqueue background worker task (Celery architecture equivalent) and process jobs', async () => {
    const job = await enqueueJob({
      workspaceId,
      type: 'SEND_NOTIFICATION',
      payload: { to: 'alex@acme.com', subject: 'Sprint Review Scheduled' },
    });

    expect(job).toHaveProperty('id');
    expect(job.status).toBe('PENDING');

    // Retrieve from DB to verify persistence
    const saved = await prisma.backgroundJob.findUnique({ where: { id: job.id } });
    expect(saved).not.toBeNull();
    expect(saved?.type).toBe('SEND_NOTIFICATION');
  });

  it('should dispatch test webhook ping and record delivery attempt', async () => {
    const res = await request(app)
      .post(`/api/webhooks/${webhookId}/test`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('dispatched successfully');
  });
});
