import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { verifyPaymentSignature } from '@/lib/razorpay';
import { settleCreditPurchase } from '@/lib/credit-purchases';
import { settleToolSubscriptionsByOrder } from '@/lib/tool-subscriptions';
import { settleWorkspaceSubscriptionsByOrder } from '@/lib/workspace-subscriptions';

/**
 * Called by the browser straight after Razorpay checkout succeeds, so the buyer
 * sees the result without waiting for the webhook. A single captured order may
 * belong to a credit top-up OR a consolidated tool/workspace invoice, so every
 * settlement path is attempted by order id (all idempotent, keyed by order id,
 * never by amount) — the same mirror the webhook uses. Whichever of the two
 * arrives first settles; the other is a no-op.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment fields' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { companyId: true },
    });
    if (!user?.companyId) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

    // Ownership stays strict for credit orders; tool/workspace orders are
    // matched against the caller's company below, so a foreign order id can
    // never be claimed from here either.
    const purchase = await prisma.creditPurchase.findUnique({ where: { orderId: razorpay_order_id } });
    if (purchase && purchase.companyId !== user.companyId) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    const credit = await settleCreditPurchase(razorpay_order_id, razorpay_payment_id);

    let toolActivated = 0;
    const toolPending = await prisma.toolSubscription.findFirst({
      where: { orderId: razorpay_order_id, companyId: user.companyId, status: 'pending' },
      select: { companyId: true },
    });
    if (toolPending) {
      toolActivated = (await settleToolSubscriptionsByOrder(user.companyId, razorpay_order_id, razorpay_payment_id)).activated;
    }

    let workspacesActivated = 0;
    const wsPending = await prisma.workspaceSubscription.findFirst({
      where: { orderId: razorpay_order_id, companyId: user.companyId, status: 'pending' },
      select: { companyId: true },
    });
    if (wsPending) {
      workspacesActivated = (await settleWorkspaceSubscriptionsByOrder(user.companyId, razorpay_order_id, razorpay_payment_id)).activated;
    }

    // Nothing this handler knows how to settle for that order.
    if (!credit.ok && toolActivated === 0 && workspacesActivated === 0) {
      console.error(`[billing/verify] ${credit.reason} for order ${razorpay_order_id}`);
      return NextResponse.json({ error: 'Payment could not be settled' }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      credits: credit.ok ? credit.credits : 0,
      alreadyPaid: credit.ok ? credit.alreadyPaid : false,
      balance: credit.ok ? credit.balance : undefined,
      toolActivated,
      workspacesActivated,
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
