import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createCheckoutSession, isStripeConfigured, isStripeWebhookConfigured } from '@/lib/stripe';
import { CREDIT_PACKS } from '@/lib/razorpay';
import {
  createToolCheckout,
  type SelectionInput,
  type ToolCycle,
  type ToolEdition,
} from '@/lib/tool-subscriptions';
import {
  createWorkspaceCheckout,
  type WorkspaceCycle,
  type WorkspaceSelectionInput,
} from '@/lib/workspace-subscriptions';
import { COUNTRY_PRICING } from '@/lib/pricing-currencies';

/**
 * International card checkout — every market except India, which stays on
 * Razorpay. Credits, tools and workspaces are one-off charges priced in USD,
 * the same catalog figures the dashboard already shows. AINOS One is a real
 * monthly subscription charged in the buyer's local currency.
 */

// India is served by Razorpay; the rest of COUNTRY_PRICING maps 1:1 to a supported Stripe currency.
const STRIPE_COUNTRIES = COUNTRY_PRICING.filter((c) => c.code !== 'IN');

function countryFor(code: unknown) {
  return STRIPE_COUNTRIES.find((c) => c.code === code) || null;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isStripeConfigured) {
      return NextResponse.json(
        { error: 'Card payments are not configured yet — please try again later or contact support.' },
        { status: 503 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Complete onboarding before subscribing' }, { status: 400 });
    }
    // Captured outside the guard: closures below (baseParams) don't inherit
    // the optional-chain narrowing, and companyId must be a plain string there.
    const companyId: string = user.companyId;

    const body = await req.json();
    const country = countryFor(body?.country);
    if (!country) {
      return NextResponse.json(
        { error: 'Choose a supported billing country (India pays through Razorpay).' },
        { status: 400 }
      );
    }

    const kind = String(body?.kind || '');
    const origin = req.nextUrl.origin;
    const successUrl = (path: string) => `${origin}${path}?payment=stripe&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = (path: string) => `${origin}${path}?payment=cancelled`;

    const baseParams = (path: string): Record<string, string> => ({
      customer_email: session.user.email,
      success_url: successUrl(path),
      cancel_url: cancelUrl(path),
      'metadata[companyId]': companyId,
    });

    if (kind === 'credits') {
      const pack = CREDIT_PACKS.find((p) => p.credits === Number(body?.creditPackId));
      if (!pack) return NextResponse.json({ error: 'Invalid credit pack' }, { status: 400 });

      const amountMinor = Math.round(pack.price * 100); // USD cents — packs are priced in USD natively here
      const checkout = await createCheckoutSession({
        mode: 'payment',
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][unit_amount]': String(amountMinor),
        'line_items[0][price_data][product_data][name]': `AINOS ${pack.label} — ${pack.credits.toLocaleString('en-US')} credits`,
        'line_items[0][quantity]': '1',
        ...baseParams('/billing/credits'),
        'metadata[kind]': 'credits',
        'metadata[credits]': String(pack.credits),
      });

      // Recorded before payment, exactly like the Razorpay flow: the webhook
      // and the browser confirmation settle by this id, idempotently.
      await prisma.creditPurchase.create({
        data: {
          orderId: checkout.id,
          companyId: user.companyId,
          credits: pack.credits,
          amountMinor,
          currency: 'USD',
          displayUsd: pack.price,
        },
      });

      return NextResponse.json({ url: checkout.url, sessionId: checkout.id });
    }

    if (kind === 'tools' || kind === 'workspaces') {
      // The createSession callback below IS the payment rail, so the checkout
      // helpers take the paid path regardless of Razorpay configuration — no
      // dev-stub free activation can leak into a Stripe flow.

      const raw: unknown[] = Array.isArray(body?.selections) ? body.selections : [body];
      const selections = raw
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
        .map((x) => kind === 'tools'
          ? {
              key: String(x.key ?? ''),
              edition: Number(x.edition ?? 2) as ToolEdition,
              cycle: (x.cycle === 'annual' ? 'annual' : 'monthly') as ToolCycle,
              seats: x.seats === undefined ? undefined : Number(x.seats),
            }
          : {
              key: String(x.key ?? ''),
              cycle: (x.cycle === 'annual' ? 'annual' : 'monthly') as WorkspaceCycle,
              seats: x.seats === undefined ? undefined : Number(x.seats),
            })
        .filter((s) => s.key);

      if (selections.length === 0) {
        return NextResponse.json({ error: 'Select at least one item' }, { status: 400 });
      }

      // One consolidated card charge for the whole selection. The callback
      // returns the session id in place of a Razorpay order id, so the pending
      // ledger rows link to exactly what the webhook settles on.
      let checkoutUrl: string | null = null;
      const createSession = async (amountMinor: number): Promise<{ id: string }> => {
        const checkout = await createCheckoutSession({
          mode: 'payment',
          'line_items[0][price_data][currency]': 'usd',
          'line_items[0][price_data][unit_amount]': String(amountMinor),
          'line_items[0][price_data][product_data][name]':
            kind === 'tools' ? 'AINOS tool subscriptions' : 'AINOS workspace subscriptions',
          'line_items[0][quantity]': '1',
          ...baseParams('/billing'),
          'metadata[kind]': kind,
        });
        checkoutUrl = checkout.url;
        return { id: checkout.id };
      };

      const intent = kind === 'tools'
        ? await createToolCheckout(user.companyId, selections as SelectionInput[], createSession)
        : await createWorkspaceCheckout(user.companyId, selections as WorkspaceSelectionInput[], createSession);

      if (intent.directlyActivated || !checkoutUrl) {
        return NextResponse.json({ error: 'Card checkout could not be created' }, { status: 500 });
      }
      return NextResponse.json({ url: checkoutUrl, orderId: intent.orderId });
    }

    if (kind === 'one') {
      if (!isStripeWebhookConfigured) {
        return NextResponse.json(
          { error: 'Card subscriptions are not configured yet — please try again later or contact support.' },
          { status: 503 }
        );
      }

      const checkout = await createCheckoutSession({
        mode: 'subscription',
        'line_items[0][price_data][currency]': country.currency.toLowerCase(),
        'line_items[0][price_data][unit_amount]': String(country.price * 100),
        'line_items[0][price_data][recurring][interval]': 'month',
        'line_items[0][price_data][product_data][name]': 'AINOS One — every app, one price',
        'line_items[0][quantity]': '1',
        ...baseParams('/billing'),
        'metadata[kind]': 'one',
        'metadata[country]': country.code,
        // The subscription carries the company id forward to every renewal invoice.
        'subscription_data[metadata][kind]': 'one',
        'subscription_data[metadata][companyId]': user.companyId,
      });
      return NextResponse.json({ url: checkout.url, sessionId: checkout.id });
    }

    return NextResponse.json({ error: 'Unknown checkout kind' }, { status: 400 });
  } catch (error) {
    console.error('Error creating Stripe checkout:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
