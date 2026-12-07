import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { recordAudit } from '@/lib/audit';
import { ADMIN_EMAILS } from '@/lib/admin';
import { sendEmail, isEmailConfigured } from '@/lib/email';

/** Escapes the few user-shaped strings that reach the owner email body. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

/**
 * The subscription price is collected by manual bank transfer, and a bank
 * cannot tell the app when money has landed. The buyer taps "I've sent the
 * transfer" after paying: the claim is audited against the company and the
 * platform owner receives one email carrying everything needed to match the
 * deposit in the statement and activate the plan. WhatsApp on the billing
 * page stays as a backup channel, but nothing depends on it.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const label = typeof body?.label === 'string' ? body.label.slice(0, 200).trim() : '';
    const amountInr = Number(body?.amountInr);
    if (!label || !Number.isFinite(amountInr) || amountInr < 0) {
      return NextResponse.json({ error: 'Invalid claim details' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, companyId: true },
    });
    if (!user?.companyId) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

    const [company, subscription] = await Promise.all([
      prisma.company.findUnique({ where: { id: user.companyId }, select: { name: true } }),
      prisma.subscription.findFirst({
        where: { companyId: user.companyId },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      }),
    ]);

    await recordAudit({
      companyId: user.companyId,
      entity: 'subscription',
      entityId: subscription?.id ?? user.companyId,
      action: 'transfer_claimed',
      actor: { id: user.id, email: session.user.email },
      summary: `${label} transfer claimed at ₹${amountInr}/month`,
      changes: { label, amountInr },
    });

    // The claim is already recorded above, so the owner email is best-effort:
    // an unconfigured transport must never fail the buyer's confirmation.
    let emailSent = false;
    const recipient = ADMIN_EMAILS[0];
    if (recipient && isEmailConfigured()) {
      try {
        const amountText = `₹${amountInr.toLocaleString('en-IN')}`;
        await sendEmail({
          to: recipient,
          subject: `AINOS transfer claim: ${label} (${amountText}/month)`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 24px; background: #f8f7fc;">
              <div style="background: white; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
                <p style="margin: 0; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #6b7280;">Bank transfer claimed</p>
                <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700; color: #111827;">${escapeHtml(label)} · ${amountText}/month</h1>
                <div style="background: #f8f7fc; border: 1px solid #e9e5f5; border-radius: 12px; padding: 18px; margin: 20px 0;">
                  <p style="margin: 0 0 8px; font-size: 14px; color: #111827;"><strong>Company:</strong> ${escapeHtml(company?.name ?? '(unknown)')}</p>
                  <p style="margin: 0 0 8px; font-size: 14px; color: #111827;"><strong>Buyer email:</strong> ${escapeHtml(session.user.email)}</p>
                  <p style="margin: 0; font-size: 14px; color: #111827;"><strong>Claimed:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
                </div>
                <p style="margin: 0; font-size: 13px; color: #6b7280; line-height: 1.6;">
                  Match the ${amountText} deposit in the SVC Co-operative Bank statement, then switch the plan on for this company in the admin panel.
                </p>
              </div>
            </div>`,
        });
        emailSent = true;
      } catch (error) {
        console.error('Error sending transfer claim email:', error);
      }
    }

    return NextResponse.json({ ok: true, emailSent });
  } catch (error) {
    console.error('Error recording transfer claim:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
