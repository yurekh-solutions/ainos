import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';
import { SITE_URL } from './seo';

/**
 * Renewal reminders for the prepaid model.
 *
 * Nothing in AINOS auto-debits: a paid period simply ends and the cron locks
 * access. Revenue leaks when the owner forgets to renew, so three days before
 * a period lapses the owner gets an email plus an in-app notification.
 *
 * Dedupe is schema-free: the Notification table doubles as the reminder ledger,
 * keyed on the deterministic `${label} renewal due ${date}` title. The daily
 * cron therefore sends exactly one reminder per period end, no matter how many
 * times a day it is triggered.
 */

const REMINDER_WINDOW_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

interface PendingReminder {
  family: 'plan' | 'tool' | 'workspace';
  companyId: string;
  title: string;
  message: string;
  subject: string;
  html: string;
}

function inr(amountMinor: number): string {
  return `₹${(amountMinor / 100).toLocaleString('en-IN')}`;
}

function expiryLabel(endsAt: Date): string {
  return endsAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function renewalEmail(label: string, dateStr: string, amount: string | null): { subject: string; html: string } {
  const subject = `Action needed: ${label} expires ${dateStr}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px">
      <h2 style="color:#111827">Your ${label} period ends on ${dateStr}</h2>
      <p style="color:#374151">AINOS does not charge your card automatically — paid access simply pauses when a period ends. Renew before <strong>${dateStr}</strong> and nothing changes for your team.</p>
      ${amount ? `<p style="color:#374151">Renewal amount: <strong>${amount}</strong></p>` : ''}
      <div style="text-align:center;margin:28px 0">
        <a href="${SITE_URL}/billing" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#4c1d95 0%,#6d28d9 100%);color:white;text-decoration:none;border-radius:12px;font-weight:600;font-size:15px">Renew now</a>
      </div>
      <p style="color:#374151">Anything you purchased stays untouched — credits never expire, and locked tools come back the moment the renewal is paid.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
      <p style="font-size:12px;color:#9ca3af">Sent via AINOS Business Suite</p>
    </div>
  `;
  return { subject, html };
}

/**
 * Collect every active subscription whose period ends within the reminder
 * window. Plan subscriptions with a monthly credit grant are excluded — the
 * cron's refill branch rolls their period forward automatically, so reminding
 * them would spam owners about a renewal that never happens.
 */
async function collectReminders(now: Date): Promise<PendingReminder[]> {
  const horizon = new Date(now.getTime() + REMINDER_WINDOW_DAYS * DAY_MS);
  const window = { gt: now, lte: horizon };

  const [planSubs, toolSubs, workspaceSubs] = await Promise.all([
    prisma.subscription.findMany({
      where: {
        status: 'active',
        companyId: { not: null },
        monthlyCreditGrant: 0,
        currentPeriodEnd: window,
      },
    }),
    prisma.toolSubscription.findMany({ where: { status: 'active', currentPeriodEnd: window } }),
    prisma.workspaceSubscription.findMany({ where: { status: 'active', currentPeriodEnd: window } }),
  ]);

  const reminders: PendingReminder[] = [];

  for (const sub of planSubs) {
    if (!sub.companyId || !sub.currentPeriodEnd) continue;
    const label = sub.planName || sub.plan || 'AINOS plan';
    const dateStr = expiryLabel(sub.currentPeriodEnd);
    const amount = sub.amount ? inr(Math.round(sub.amount * 100)) : null;
    reminders.push({
      family: 'plan',
      companyId: sub.companyId,
      title: `${label} renewal due ${dateStr}`,
      message: `${label} ends on ${dateStr}. Renew to keep access.`,
      ...renewalEmail(label, dateStr, amount),
    });
  }

  for (const sub of toolSubs) {
    if (!sub.currentPeriodEnd) continue;
    const dateStr = expiryLabel(sub.currentPeriodEnd);
    reminders.push({
      family: 'tool',
      companyId: sub.companyId,
      title: `${sub.label} renewal due ${dateStr}`,
      message: `${sub.label} ends on ${dateStr}. Renew for ${inr(sub.priceMinor)} to keep access.`,
      ...renewalEmail(sub.label, dateStr, inr(sub.priceMinor)),
    });
  }

  for (const sub of workspaceSubs) {
    if (!sub.currentPeriodEnd) continue;
    const dateStr = expiryLabel(sub.currentPeriodEnd);
    reminders.push({
      family: 'workspace',
      companyId: sub.companyId,
      title: `${sub.label} renewal due ${dateStr}`,
      message: `${sub.label} workspace ends on ${dateStr}. Renew for ${inr(sub.priceMinor)} to keep access.`,
      ...renewalEmail(sub.label, dateStr, inr(sub.priceMinor)),
    });
  }

  return reminders;
}

/**
 * Send one reminder per period end. Idempotent across repeated triggers: a
 * Notification row with the same deterministic title means it already went
 * out. Emails go to the company's owner users; the in-app notification is
 * written regardless, so a failed email still leaves a visible nudge.
 */
export async function sendRenewalReminders(now = new Date()): Promise<{
  plans: number;
  tools: number;
  workspaces: number;
  emails: number;
}> {
  const pending = await collectReminders(now);

  let plans = 0;
  let tools = 0;
  let workspaces = 0;
  let emails = 0;

  for (const reminder of pending) {
    const alreadySent = await prisma.notification.findFirst({
      where: { companyId: reminder.companyId, type: 'renewal-reminder', title: reminder.title },
      select: { id: true },
    });
    if (alreadySent) continue;

    switch (reminder.family) {
      case 'plan': plans++; break;
      case 'tool': tools++; break;
      case 'workspace': workspaces++; break;
    }

    await prisma.notification.create({
      data: {
        companyId: reminder.companyId,
        type: 'renewal-reminder',
        title: reminder.title,
        message: reminder.message,
      },
    });

    const owners = await prisma.user.findMany({
      where: { companyId: reminder.companyId, role: 'owner' },
      select: { email: true },
    });

    for (const owner of owners) {
      if (!owner.email || !/\S+@\S+\.\S+/.test(owner.email)) continue;
      try {
        await sendEmail({ to: owner.email, subject: reminder.subject, html: reminder.html });
        emails++;
      } catch (error) {
        console.error(`[Cron] Renewal reminder email to ${owner.email} failed:`, error);
      }
    }
  }

  return { plans, tools, workspaces, emails };
}
