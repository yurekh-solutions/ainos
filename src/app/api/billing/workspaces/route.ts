import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createOrder, isRazorpayConfigured, USD_INR_RATE } from '@/lib/razorpay';
import {
  listWorkspaceOfferingsForCompany,
  createWorkspaceCheckout,
  type WorkspaceSelectionInput,
  type WorkspaceCycle,
} from '@/lib/workspace-subscriptions';
import { getVerticalsForUser } from '@/lib/entitlements';
import { findUserByEmail } from '@/lib/identity';

async function resolveCompanyId(req: NextRequest): Promise<{ email: string; companyId: string } | NextResponse> {
  const session = await getServerSession(req);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { companyId: true } });
  if (!user?.companyId) return NextResponse.json({ error: 'Complete onboarding before subscribing' }, { status: 400 });
  return { email: session.user.email, companyId: user.companyId };
}

// GET /api/billing/workspaces — workspace catalog + this company's live subs.
// Each row also carries `open`, the access the gates themselves would grant
// (paid row, trial, AINOS One or a company grant). Access is per workspace and
// is read from the entitlement engine, never from the country on the screen, so
// changing the billing market can only move money — never a workspace.
export async function GET(req: NextRequest) {
  const ctx = await resolveCompanyId(req);
  if (ctx instanceof NextResponse) return ctx;
  try {
    const [workspaces, user] = await Promise.all([
      listWorkspaceOfferingsForCompany(ctx.companyId),
      findUserByEmail(ctx.email),
    ]);
    const openKeys = new Set(await getVerticalsForUser(user, ctx.email));
    return NextResponse.json({
      workspaces: workspaces.map((w) => ({ ...w, open: openKeys.has(w.key) })),
    });
  } catch (error) {
    console.error('Error listing workspace subscriptions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/billing/workspaces — one consolidated checkout across selected workspaces.
// body: { selections: [{ key, cycle, seats }] } OR a single { key, cycle, seats }.
export async function POST(req: NextRequest) {
  const ctx = await resolveCompanyId(req);
  if (ctx instanceof NextResponse) return ctx;
  try {
    const body = await req.json();
    const raw: unknown[] = Array.isArray(body?.selections)
      ? body.selections
      : [body];
    // One billing market per order: the client sends body-level country (its
    // saved picker value); per-item values are honoured if a caller sets them.
    const country = typeof body?.country === 'string' ? body.country : undefined;

    const selections: WorkspaceSelectionInput[] = raw
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
      .map((x) => ({
        key: String(x.key ?? ''),
        cycle: (x.cycle === 'annual' ? 'annual' : 'monthly') as WorkspaceCycle,
        seats: x.seats === undefined ? undefined : Number(x.seats),
        country: typeof x.country === 'string' ? x.country : country,
      }))
      .filter((s) => s.key);

    if (selections.length === 0) {
      return NextResponse.json({ error: 'Select at least one workspace' }, { status: 400 });
    }

    // Fail closed in production: a missing gateway must never unlock anything
    // for nothing. Local development keeps the free dev-stub activation so the
    // flow stays testable before keys are wired.
    if (!isRazorpayConfigured && process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Payments are not configured yet — please try again later or contact support.' },
        { status: 503 },
      );
    }

    // The callback is the payment rail: pass one only when Razorpay is wired,
    // otherwise createWorkspaceCheckout rides its dev-stub free activation.
    // Razorpay always settles in INR, so the amount it was actually opened with
    // is echoed back — the browser must never pair an INR order with the USD
    // catalog figure.
    const settled: { chargeAmountMinor?: number; chargeCurrency?: string } = {};
    const intent = await createWorkspaceCheckout(
      ctx.companyId,
      selections,
      isRazorpayConfigured
        ? async (amountMinor, receipt, currency) => {
            // India intents already carry INR paise; USD intents convert at the
            // configured rate so a $25 workspace is not charged as Rs.25 (the
            // credit-pack flow does the same via packAmountMinor).
            const chargeMinor = currency === 'INR'
              ? amountMinor
              : Math.round((amountMinor / 100) * USD_INR_RATE) * 100;
            const order = await createOrder(chargeMinor, receipt);
            settled.chargeAmountMinor = chargeMinor;
            settled.chargeCurrency = 'INR';
            return { id: order.id };
          }
        : undefined,
    );

    return NextResponse.json({ ok: true, companyId: ctx.companyId, ...intent, ...settled });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error creating workspace checkout:', error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
