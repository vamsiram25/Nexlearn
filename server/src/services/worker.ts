import { prisma } from '../prisma/prisma.js';
import { dispatchWorkspaceWebhook } from './webhookDispatcher.js';

export interface JobData {
  workspaceId?: string;
  type: 'SEND_NOTIFICATION' | 'GENERATE_REPORT' | 'DISPATCH_WEBHOOK' | 'CLEANUP_OLD_DATA';
  payload: Record<string, any>;
  scheduledAt?: Date;
}

/**
 * Enqueue a background task into the resilient queue (Celery equivalent in Node.js)
 */
export const enqueueJob = async (job: JobData) => {
  return await prisma.backgroundJob.create({
    data: {
      workspaceId: job.workspaceId || null,
      type: job.type,
      payload: JSON.stringify(job.payload),
      scheduledAt: job.scheduledAt || new Date(),
      status: 'PENDING',
    },
  });
};

/**
 * Background worker execution loop
 * Processes pending background tasks with exponential backoff and retry support
 */
export class BackgroundWorker {
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  start(intervalMs: number = 3000) {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log('[Worker] Background Job Processor started (Celery equivalent)');

    this.intervalId = setInterval(async () => {
      await this.processNextBatch();
    }, intervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('[Worker] Background Job Processor stopped');
  }

  async processNextBatch(limit: number = 5) {
    try {
      const now = new Date();
      const pendingJobs = await prisma.backgroundJob.findMany({
        where: {
          status: 'PENDING',
          scheduledAt: { lte: now },
        },
        take: limit,
        orderBy: { scheduledAt: 'asc' },
      });

      for (const job of pendingJobs) {
        await this.executeJob(job);
      }
    } catch (err) {
      // Ignore if db is busy or during teardown
    }
  }

  private async executeJob(job: any) {
    // Mark as PROCESSING
    await prisma.backgroundJob.update({
      where: { id: job.id },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    });

    try {
      const payload = JSON.parse(job.payload);

      switch (job.type) {
        case 'SEND_NOTIFICATION':
          // Simulate email/slack dispatch
          console.log(`[Worker] Notification sent to ${payload.to}: ${payload.subject}`);
          break;

        case 'GENERATE_REPORT':
          // Simulate sprint burndown computation & PDF export
          console.log(`[Worker] Report generated for sprint ${payload.sprintId}`);
          break;

        case 'DISPATCH_WEBHOOK':
          if (job.workspaceId) {
            await dispatchWorkspaceWebhook(job.workspaceId, payload.eventType, payload.eventData);
          }
          break;

        default:
          console.log(`[Worker] Unknown task type: ${job.type}`);
      }

      // Mark COMPLETED
      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });
    } catch (err: any) {
      const newAttempts = job.attempts + 1;
      const willRetry = newAttempts < job.maxAttempts;

      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: {
          status: willRetry ? 'PENDING' : 'FAILED',
          lastError: err.message || 'Job execution error',
          // Exponential backoff
          scheduledAt: willRetry ? new Date(Date.now() + Math.pow(2, newAttempts) * 1000) : job.scheduledAt,
        },
      });
    }
  }
}

export const backgroundWorker = new BackgroundWorker();
