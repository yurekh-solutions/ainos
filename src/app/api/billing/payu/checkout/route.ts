import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { CREDIT_PACKS, packAmountMinor, USD_INR_RATE } from '@/lib/razorpay';
import { buildPayuIntent, isPayuConfigured, newPayuTxnId, type PayuKind } from '@/lib/payu';
import {
  createToolCheckout,
  type SelectionInput,
  type ToolEdition,
  type ToolCycle,
} from '@/lib/tool-subscriptions';
import {
  createWorkspaceCheckout,
  type WorkspaceSelectionInput,
  type WorkspaceCycle,
} from '@/lib/workspace-subscriptions';

async function resolveUser(req: NextRequest) {
  const session = await getServerSession(req);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user?.companyId) return NextResponse.json({ error: 'Complete onboarding before subscribing' }, { status: 400 });
  // companyId is narrowed to string by the guard above, so callers get a
  // non-null value without repeating the check.
  return { user, companyId: user.companyId } as const;
}

// POST /api/billing/payu/checkout — the international/backup rail. Same input
// contracts as /api/billing/checkout, /tools and /workspaces, but instead of a
// Razorpay order the response is a signed PayU intent the browser form-POSTs
// to PayU's hosted page. Rows are persisted pending now; the callback settles
// them through the exact same idempotent functions the Razorpay flows use.
export async function POST(req: NextRequest) {
  const ctx = await resolveUser(req);
  if (ctx instanceof NextResponse) return ctx;

  if (!isPayuConfigured) {
    return NextResponse.json(
      { error: 'PayU is not connected yet — use the standard checkout.' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const kind: PayuKind = body?.kind;
    if (kind !== 'credits' && kind !== 'tools' && kind !== 'workspaces') {
      return NextResponse.json({ error: 'Invalid checkout kind' }, { status: 400 });
    }

    const txnid = newPayuTxnId();
    // The rupee charge: credit packs already carry INR minor units; tool and
    // workspace selections are priced in USD, so the rail callback captures
    // the catalog total and it is converted exactly like the Razorpay order.
    let chargeMinor = 0;
    const productinfo =
      kind === 'credits'
        ? 'AINOS credits'
        : kind === 'tools'
          ? 'AINOS tool subscription'
          : 'AINOS workspace subscription';

    if (kind === 'credits') {
      const pack = CREDIT_PACKS.find((p) => p.credits === body?.creditPackId);
      if (!pack) return NextResponse.json({ error: 'Invalid credit pack' }, { status: 400 });
      chargeMinor = packAmountMinor(pack);

      // Recorded before the customer pays: the callback settles by order id,
      // so a retried delivery can never credit the wallet twice.
      await prisma.creditPurchase.create({
        data: {
          orderId: txnid,
          companyId: ctx.companyId,
          credits: pack.credits,
          amountMinor: chargeMinor,
          currency: 'INR',
          displayUsd: pack.price,
        },
      });
    } else if (kind === 'tools') {
      const raw: unknown[] = Array.isArray(body?.selections) ? body.selections : [body];
      const selections: SelectionInput[] = raw
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
        .map((x) => ({
          key: String(x.key ?? ''),
          edition: Number(x.edition ?? 2) as ToolEdition,
          cycle: (x.cycle === 'annual' ? 'annual' : 'monthly') as ToolCycle,
          seats: x.seats === undefined ? undefined : Number(x.seats),
        }))
        .filter((s) => s.key);
      if (selections.length === 0) {
        return NextResponse.json({ error: 'Select at least one tool' }, { status: 400 });
      }

      // The callback is the payment rail: returning the txnid persists the
      // pending rows against it without touching any gateway yet.
      const intent = await createToolCheckout(ctx.companyId, selections, async (amountMinor) => {
        chargeMinor = Math.round((amountMinor / 100) * USD_INR_RATE) * 100;
        return { id: txnid };
      });
      if (intent.directlyActivated) {
        return NextResponse.json({ error: 'PayU checkout could not be created' }, { status: 500 });
      }
    } else {
      const raw: unknown[] = Array.isArray(body?.selections) ? body.selections : [body];
      const selections: WorkspaceSelectionInput[] = raw
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
        .map((x) => ({
          key: String(x.key ?? ''),
          cycle: (x.cycle === 'annual' ? 'annual' : 'monthly') as WorkspaceCycle,
          seats: x.seats === undefined ? undefined : Number(x.seats),
        }))
        .filter((s) => s.key);
      if (selections.length === 0) {
        return NextResponse.json({ error: 'Select at least one workspace' }, { status: 400 });
      }

      const intent = await createWorkspaceCheckout(ctx.companyId, selections, async (amountMinor, _receipt, currency) => {
        // PayU settles in INR: India intents arrive already in paise, USD intents convert.
        chargeMinor = currency === 'INR' ? amountMinor : Math.round((amountMinor / 100) * USD_INR_RATE) * 100;
        return { id: txnid };
      });
      if (intent.directlyActivated) {
        return NextResponse.json({ error: 'PayU checkout could not be created' }, { status: 500 });
      }
    }

    if (chargeMinor < 100) {
      return NextResponse.json({ error: 'Amount below the minimum charge' }, { status: 400 });
    }

    const intent = buildPayuIntent({
      txnid,
      amount: (chargeMinor / 100).toFixed(2),
      productinfo,
      firstname: (ctx.user.name || '').trim().split(/\s+/)[0] || 'AINOS',
      email: ctx.user.email,
      phone: ctx.user.phone || undefined,
      udf1: kind,
    });

    return NextResponse.json({ ok: true, txnid, ...intent });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error creating PayU checkout:', error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
