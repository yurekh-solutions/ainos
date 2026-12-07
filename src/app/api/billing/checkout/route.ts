import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createOrder, CREDIT_PACKS, packAmountMinor, isRazorpayConfigured } from '@/lib/razorpay';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { creditPackId } = body;

    if (!isRazorpayConfigured) {
      return NextResponse.json(
        { error: 'Payments are not configured yet — please try again later or contact support.' },
        { status: 503 }
      );
    }

    const pack = CREDIT_PACKS.find(p => p.credits === creditPackId);
    if (!pack) {
      return NextResponse.json({ error: 'Invalid credit pack' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const receipt = `credits_${user.companyId}_${Date.now()}`;
    const amountMinor = packAmountMinor(pack);
    const order = await createOrder(amountMinor, receipt);

    // Recorded before the customer pays: the webhook settles by order id, so a
    // retried delivery can never credit the wallet twice.
    await prisma.creditPurchase.create({
      data: {
        orderId: order.id,
        companyId: user.companyId,
        credits: pack.credits,
        amountMinor,
        currency: 'INR',
        displayUsd: pack.price,
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: amountMinor,
      currency: 'INR',
      displayUsd: pack.price,
      credits: pack.credits,
      keyId: process.env.RAZORPAY_KEY_ID,
      companyId: user.companyId
    });
  } catch (error) {
    console.error('Error creating checkout:', error);
    // Surface the real reason (bad keys, amount, Razorpay API errors) so the
    // buyer's notice is actionable instead of a bare "Internal server error".
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  // The catalogue is quoted in USD but charged in INR, so the rupee figure is
  // published alongside it rather than computed only at payment time.
  return NextResponse.json(
    CREDIT_PACKS.map((pack) => ({ ...pack, amountInr: packAmountMinor(pack) / 100 }))
  );
}
