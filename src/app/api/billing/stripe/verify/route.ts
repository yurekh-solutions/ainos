import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { retrieveCheckoutSession } from '@/lib/stripe';
import { settleCreditPurchase } from '@/lib/credit-purchases';
import { settleToolSubscriptionsByOrder } from '@/lib/tool-subscriptions';
import { settleWorkspaceSubscriptionsByOrder } from '@/lib/workspace-subscriptions';

/**
 * Browser-side confirmation after Stripe Checkout redirects back, so credits
 * and subscriptions land without waiting for the webhook. The webhook remains
 * authoritative; whichever arrives first settles and the other is a no-op.
 * AINOS One is absent here on purpose — subscription periods only extend on
 * invoice.paid from the webhook, otherwise the first invoice would be counted
 * twice.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const sessionId = req.nextUrl.searchParams.get('session_id');
    if (!sessionId) return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { companyId: true },
    });
    if (!user?.companyId) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

    const checkout = await retrieveCheckoutSession(sessionId);
    if (checkout.payment_status !== 'paid') {
      return NextResponse.json({ paid: false });
    }
    // Never settle someone else's session.
    if (checkout.metadata?.companyId && checkout.metadata.companyId !== user.companyId) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const kind = checkout.metadata?.kind || '';

    if (kind === 'credits') {
      const result = await settleCreditPurchase(
        sessionId,
        checkout.payment_intent || '',
        checkout.amount_total ?? undefined
      );
      if (!result.ok) {
        console.error(`[billing/stripe/verify] ${result.reason} for session ${sessionId}`);
        return NextResponse.json({ error: 'Payment could not be settled' }, { status: 409 });
      }
      return NextResponse.json({
        paid: true,
        kind,
        credits: result.credits,
        alreadyPaid: result.alreadyPaid,
        balance: result.balance,
      });
    }

    if (kind === 'tools') {
      const result = await settleToolSubscriptionsByOrder(user.companyId, sessionId, checkout.payment_intent || '');
      return NextResponse.json({ paid: true, kind, toolActivated: result.activated });
    }

    if (kind === 'workspaces') {
      const result = await settleWorkspaceSubscriptionsByOrder(user.companyId, sessionId, checkout.payment_intent || '');
      return NextResponse.json({ paid: true, kind, workspacesActivated: result.activated });
    }

    return NextResponse.json({ paid: true, kind, pending: true });
  } catch (error) {
    console.error('Error verifying Stripe session:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
