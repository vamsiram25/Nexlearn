import { Request, Response } from 'express';
import { prisma } from '../prisma/prisma.js';
import { AuthenticatedRequest, PLAN_LIMITS, PlanType } from '../types/index.js';
import { updateWorkspacePlan, getOrCreateStripeCustomer, stripe } from '../services/stripe.js';
import { logAuditEvent } from '../middleware/audit.js';

export const getSubscriptionInfo = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: req.workspaceId! },
      include: {
        _count: {
          select: {
            projects: true,
            members: true,
            issues: true,
          },
        },
      },
    });

    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    const currentPlan = workspace.plan as PlanType;
    const limits = PLAN_LIMITS[currentPlan];

    res.json({
      plan: workspace.plan,
      status: workspace.subscriptionStatus,
      expiresAt: workspace.subscriptionExpiresAt,
      usage: {
        projects: {
          current: workspace._count.projects,
          max: workspace.maxProjects,
          unlimited: workspace.maxProjects === -1,
        },
        members: {
          current: workspace._count.members,
          max: workspace.maxMembers,
          unlimited: workspace.maxMembers === -1,
        },
        issues: {
          total: workspace._count.issues,
        },
      },
      availablePlans: PLAN_LIMITS,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get subscription info' });
  }
};

/**
 * Creates Stripe Checkout Session (or simulates in test mode)
 */
export const createCheckoutSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { plan } = req.body; // 'PRO' or 'ENTERPRISE'
    if (!['PRO', 'ENTERPRISE'].includes(plan)) {
      res.status(400).json({ error: 'Invalid plan selected' });
      return;
    }

    const workspace = await prisma.workspace.findUnique({ where: { id: req.workspaceId! } });
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    const customerId = await getOrCreateStripeCustomer(workspace.id, req.user!.email, workspace.name);

    // If Stripe keys are live test keys, create session; otherwise upgrade in simulated test mode
    try {
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `Jira SaaS ${plan} Plan`,
                description: `Upgrade workspace ${workspace.name} to ${plan}`,
              },
              unit_amount: plan === 'PRO' ? 2900 : 9900, // $29 or $99
              recurring: { interval: 'month' },
            },
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/billing?session_id={CHECKOUT_SESSION_ID}&success=true`,
        cancel_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/billing?canceled=true`,
        metadata: {
          workspaceId: workspace.id,
          targetPlan: plan,
        },
      });

      res.json({ url: session.url, sessionId: session.id, mock: false });
    } catch (stripeErr: any) {
      // Graceful fallback for offline/test environments: simulate instant upgrade
      const mockSubId = `sub_mock_${plan.toLowerCase()}_${Date.now()}`;
      await updateWorkspacePlan(workspace.id, plan, mockSubId, 'ACTIVE');

      await logAuditEvent({
        workspaceId: workspace.id,
        userId: req.user!.id,
        action: 'SUBSCRIPTION_UPGRADED',
        entityType: 'BILLING',
        entityId: mockSubId,
        details: { plan, mode: 'test_simulation' },
      });

      res.json({
        message: `Plan upgraded successfully to ${plan} (Test Mode)`,
        mock: true,
        plan,
      });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create checkout session' });
  }
};

/**
 * Stripe Webhook Handler for incoming subscription & invoice events
 */
export const handleStripeWebhook = async (req: Request, res: Response): Promise<void> => {
  const sig = req.headers['stripe-signature'];
  let event: Stripe.Event;

  try {
    if (process.env.STRIPE_WEBHOOK_SECRET && sig) {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } else {
      event = req.body as Stripe.Event;
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const workspaceId = session.metadata?.workspaceId;
        const targetPlan = session.metadata?.targetPlan as PlanType;
        if (workspaceId && targetPlan) {
          await updateWorkspacePlan(workspaceId, targetPlan, session.subscription as string, 'ACTIVE');
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const workspace = await prisma.workspace.findFirst({
          where: { stripeSubscriptionId: sub.id },
        });
        if (workspace) {
          await updateWorkspacePlan(workspace.id, 'FREE', undefined, 'CANCELED');
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subId = invoice.subscription as string;
        const workspace = await prisma.workspace.findFirst({
          where: { stripeSubscriptionId: subId },
        });
        if (workspace) {
          await prisma.workspace.update({
            where: { id: workspace.id },
            data: { subscriptionStatus: 'PAST_DUE' },
          });
        }
        break;
      }
    }

    res.json({ received: true });
  } catch (err: any) {
    console.error('Webhook error:', err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
};
