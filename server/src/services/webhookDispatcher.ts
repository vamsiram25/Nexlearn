import crypto from 'crypto';
import { prisma } from '../prisma/prisma.js';

export interface WebhookEventPayload {
  event: string;
  workspaceId: string;
  timestamp: string;
  data: Record<string, any>;
}

/**
 * Signs webhook payload with HMAC-SHA256 for sender verification
 */
export const signPayload = (payload: string, secret: string): string => {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
};

/**
 * Dispatches an event to all active webhooks subscribed to this event in the workspace
 */
export const dispatchWorkspaceWebhook = async (
  workspaceId: string,
  eventType: string,
  eventData: Record<string, any>
): Promise<void> => {
  try {
    const webhooks = await prisma.webhook.findMany({
      where: {
        workspaceId,
        isActive: true,
      },
    });

    const payloadObj: WebhookEventPayload = {
      event: eventType,
      workspaceId,
      timestamp: new Date().toISOString(),
      data: eventData,
    };
    const payloadString = JSON.stringify(payloadObj);

    for (const hook of webhooks) {
      // Check if subscribed to event or '*'
      const subscribedEvents = hook.events.split(',').map((e) => e.trim());
      if (!subscribedEvents.includes('*') && !subscribedEvents.includes(eventType)) {
        continue;
      }

      const signature = signPayload(payloadString, hook.secret);

      // Async fetch delivery
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(hook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Jira-Saas-Event': eventType,
            'X-Jira-Saas-Signature': signature,
            'User-Agent': 'JiraSaas-Webhook-Dispatcher/1.0',
          },
          body: payloadString,
          signal: controller.signal,
        });

        clearTimeout(timeout);

        await prisma.webhookDelivery.create({
          data: {
            webhookId: hook.id,
            event: eventType,
            payload: payloadString,
            statusCode: response.status,
            status: response.ok ? 'SUCCESS' : 'FAILED',
            error: response.ok ? null : `HTTP status ${response.status}`,
          },
        });
      } catch (err: any) {
        await prisma.webhookDelivery.create({
          data: {
            webhookId: hook.id,
            event: eventType,
            payload: payloadString,
            statusCode: 0,
            status: 'FAILED',
            error: err.message || 'Network timeout or delivery error',
          },
        });
      }
    }
  } catch (error) {
    console.error('Error dispatching webhooks:', error);
  }
};
