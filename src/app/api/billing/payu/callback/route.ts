import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { USD_INR_RATE } from '@/lib/razorpay';
import { payuHashesMatch, payuResponseHash, type PayuKind } from '@/lib/payu';
import { settleCreditPurchase } from '@/lib/credit-purchases';
import { settleToolSubscriptionsByOrder } from '@/lib/tool-subscriptions';
import { settleWorkspaceSubscriptionsByOrder } from '@/lib/workspace-subscriptions';
import { SITE_URL } from '@/lib/seo';

/**
 * POST /api/billing/payu/callback — PayU posts the payment outcome here from
 * its own servers (surl/furl) and then bounces the buyer to where we redirect.
 * Every gate fails closed: hash first, then the order must exist, then the
 * posted amount must match what the checkout persisted, and only then does a
 * 'success' status settle — through the exact idempotent functions the
 * Razorpay webhook and verify route share, so a replay can never double-credit.
 */
function redirectTo(kind: PayuKind | null, status: 'success' | 'failure', path?: string): NextResponse {
  const target = path || (kind === 'credits' ? '/billing/credits' : '/billing');
  return NextResponse.redirect(`${SITE_URL}${target}?payment=payu&status=${status}`, 303);
}

function amountToMinor(rupees: string): number {
  const parsed = Number.parseFloat(rupees);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : -1;
}

export async function POST(req: NextRequest) {
  let kind: PayuKind | null = null;
  let txnid = '';
  try {
    const form = await req.formData();
    const get = (name: string) => String(form.get(name) ?? '');
    txnid = get('txnid');
    const status = get('status');
    const receivedHash = get('hash');
    kind = (get('udf1') || '') as PayuKind;

    if (!txnid || !status || !receivedHash) {
      console.error('[payu/callback] missing txnid/status/hash');
      return redirectTo(kind, 'failure');
    }
    if (kind !== 'credits' && kind !== 'tools' && kind !== 'workspaces') {
      console.error(`[payu/callback] unknown checkout kind for ${txnid}`);
      return redirectTo(null, 'failure');
    }

    // Integrity first: PayU signs the response exactly as posted, so anything
    // tampered with — including status and amount — dies here.
    const expectedHash = payuResponseHash({
      status,
      udf1: get('udf1'),
      udf2: get('udf2'),
      udf3: get('udf3'),
      udf4: get('udf4'),
      udf5: get('udf5'),
      email: get('email'),
      firstname: get('firstname'),
      productinfo: get('productinfo'),
      amount: get('amount'),
      txnid,
    });
    if (!payuHashesMatch(expectedHash, receivedHash)) {
      console.error(`[payu/callback] response hash mismatch for ${txnid}`);
      return redirectTo(kind, 'failure');
    }

    const postedMinor = amountToMinor(get('amount'));

    if (kind === 'credits') {
      const purchase = await prisma.creditPurchase.findUnique({ where: { orderId: txnid } });
      if (!purchase) {
        console.error(`[payu/callback] unknown credit order ${txnid}`);
        return redirectTo(kind, 'failure');
      }
      if (postedMinor !== purchase.amountMinor) {
        console.error(`[payu/callback] amount mismatch for ${txnid}: posted ${postedMinor}, expected ${purchase.amountMinor}`);
        return redirectTo(kind, 'failure');
      }
      if (status !== 'success') return redirectTo(kind, 'failure');

      const settled = await settleCreditPurchase(txnid, get('mihpayid') || `payu_${txnid}`);
      if (!settled.ok) {
        console.error(`[payu/callback] credit settlement rejected for ${txnid}: ${settled.reason}`);
        return redirectTo(kind, 'failure');
      }
      return redirectTo(kind, 'success');
    }

    const rows =
      kind === 'tools'
        ? await prisma.toolSubscription.findMany({ where: { orderId: txnid } })
        : await prisma.workspaceSubscription.findMany({ where: { orderId: txnid } });
    if (rows.length === 0) {
      console.error(`[payu/callback] no pending rows for ${txnid}`);
      return redirectTo(kind, 'failure');
    }

    // The rows carry USD catalog prices in paise; the charge was their INR
    // equivalent computed at checkout, so recompute and compare.
    const catalogUsdMinor = rows.reduce((sum, row) => sum + row.priceMinor, 0);
    const expectedMinor = Math.round((catalogUsdMinor / 100) * USD_INR_RATE) * 100;
    if (postedMinor !== expectedMinor) {
      console.error(`[payu/callback] amount mismatch for ${txnid}: posted ${postedMinor}, expected ${expectedMinor}`);
      return redirectTo(kind, 'failure');
    }
    if (status !== 'success') return redirectTo(kind, 'failure');

    const companyId = rows[0].companyId;
    const paymentId = get('mihpayid') || `payu_${txnid}`;
    if (kind === 'tools') {
      const result = await settleToolSubscriptionsByOrder(companyId, txnid, paymentId);
      console.log(`[payu/callback] settled ${txnid}: ${result.activated} tool(s) activated`);
      return redirectTo(kind, 'success');
    }
    const result = await settleWorkspaceSubscriptionsByOrder(companyId, txnid, paymentId);
    console.log(`[payu/callback] settled ${txnid}: ${result.activated} workspace(s) activated`);
    // Only workspace rows carry the vertical key — kind is 'workspaces' here,
    // but the shared rows union still needs the runtime check for TS.
    const verticalKey = 'verticalKey' in rows[0] ? rows[0].verticalKey : '';
    return redirectTo(kind, 'success', `/billing/workspaces/${encodeURIComponent(verticalKey)}`);
  } catch (error) {
    console.error(`[payu/callback] error for ${txnid}:`, error);
    return redirectTo(kind, 'failure');
  }
}
