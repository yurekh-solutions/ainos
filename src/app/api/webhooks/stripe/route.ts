import { NextRequest, NextResponse } from 'next/server';
import { isStripeWebhookConfigured, retrieveSubscription, verifyWebhookSignature } from '@/lib/stripe';
import { settleCreditPurchase } from '@/lib/credit-purchases';
import { settleToolSubscriptionsByOrder } from '@/lib/tool-subscriptions';
import { settleWorkspaceSubscriptionsByOrder } from '@/lib/workspace-subscriptions';
import { settleOneSubscriptionPayment } from '@/lib/billing';

/**
 * Stripe webhook — the authoritative settlement path, mirroring the Razorpay
 * webhook: signature-verified, order-keyed and idempotent. One-off charges
 * (credits, tools, workspaces) settle on checkout.session.completed; AINOS One
 * card subscriptions settle on invoice.paid, so every renewal extends the
 * period exactly once and nothing double-counts the first invoice.
 */
export async function POST(req: NextRequest) {
  if (!isStripeWebhookConfigured) {
    return NextResponse.json({ error: 'Stripe webhook is not configured' }, { status: 503 });
  }

  try {
    const body = await req.text();
    const signature = req.headers.get('stripe-signature') || '';
    if (!verifyWebhookSignature(body, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body) as { type: string; data?: { object?: Record<string, unknown> } };
    const object = (event.data?.object || {}) as Record<string, unknown> & {
      id?: string;
      mode?: string;
      subscription?: string;
      payment_intent?: string;
      amount_total?: number;
      amount_paid?: number;
      currency?: string;
      metadata?: Record<string, string>;
    };

    if (event.type === 'checkout.session.completed') {
      // One subscriptions settle on invoice.paid instead — settling here too
      // would extend the period twice for the same first payment.
      if (object.mode !== 'payment') {
        return NextResponse.json({ status: 'ignored', reason: 'subscription_settles_on_invoice' });
      }

      const metadata = object.metadata || {};
      const sessionId = String(object.id || '');
      const paymentIntent = object.payment_intent ? String(object.payment_intent) : '';
      const kind = metadata.kind || '';

      if (kind === 'credits') {
        const credit = await settleCreditPurchase(sessionId, paymentIntent, object.amount_total);
        if (!credit.ok) {
          console.error(`[stripe-webhook] ${credit.reason} for session ${sessionId}`);
          return NextResponse.json({ status: 'ignored', reason: credit.reason });
        }
        return NextResponse.json({ status: 'ok', credited: credit.credits, alreadyPaid: credit.alreadyPaid });
      }

      if (kind === 'tools' || kind === 'workspaces') {
        const companyId = metadata.companyId || '';
        if (!companyId) {
          console.error('[stripe-webhook] checkout session without companyId metadata', sessionId);
          return NextResponse.json({ status: 'ignored', reason: 'missing_company' });
        }
        const result = kind === 'tools'
          ? await settleToolSubscriptionsByOrder(companyId, sessionId, paymentIntent)
          : await settleWorkspaceSubscriptionsByOrder(companyId, sessionId, paymentIntent);
        return NextResponse.json({ status: 'ok', activated: result.activated });
      }

      return NextResponse.json({ status: 'ignored', reason: 'unknown_kind' });
    }

    if (event.type === 'invoice.paid') {
      const subscriptionId = object.subscription ? String(object.subscription) : '';
      if (!subscriptionId) {
        return NextResponse.json({ status: 'ignored', reason: 'not_subscription_invoice' });
      }

      // The subscription (not the invoice) carries our metadata.
      const sub = await retrieveSubscription(subscriptionId);
      const companyId = sub.metadata?.companyId || '';
      if (!companyId || sub.metadata?.kind !== 'one') {
        return NextResponse.json({ status: 'ignored', reason: 'unknown_subscription' });
      }

      const result = await settleOneSubscriptionPayment(
        companyId,
        String(object.id || subscriptionId),
        {
          amountMinor: Number(object.amount_paid || 0),
          currency: String(object.currency || 'usd'),
        },
      );
      return NextResponse.json({ status: 'ok', activated: result.activated, invoice: String(object.id || '') });
    }

    return NextResponse.json({ status: 'ignored', event: event.type });
  } catch (error) {
    console.error('Stripe webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
