import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { throttle } from '@/lib/security';
import { escapeHtml } from '@/lib/campaign-email';
import {
  enquiryNotificationEmail,
  enquiryReceiptEmail,
  isEmailConfigured,
  sendEmail,
  type WebsiteEnquiry,
} from '@/lib/email';
import { DEFAULT_LEAD_INTENT, LEAD_INTENTS, leadSource, scoreLead, type LeadIntent } from '@/lib/lead-intents';

/**
 * Public lead capture for the marketing site.
 *
 * This is the only anonymous write the site accepts, so it is defended on three
 * fronts: a per-address budget, a honeypot field that a human never sees, and a
 * minimum elapsed time that a curl loop cannot satisfy. Everything the visitor
 * typed is HTML-escaped before it reaches a mail body, and only the allowlisted
 * intent reaches a subject line.
 *
 * The row is stored before any mail is sent. A transport outage costs a
 * notification, never a lead.
 */
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FORM_MIN_MS = 2500;

/** Trim, collapse internal whitespace and cap the length. Undefined when absent. */
function clean(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : undefined;
}

function multiline(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\r\n/g, '\n').trim();
  return text ? text.slice(0, max) : undefined;
}

export async function POST(req: NextRequest) {
  const blocked = throttle(req, 'website-enquiry', 6, 10 * 60_000);
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Send a JSON body.' }, { status: 400 });
  }

  // Bots fill every input they find, including the hidden one. Answer as if it
  // worked so the spammer keeps posting into a black hole.
  if (clean(body.website, 5) || clean(body._hp, 5)) {
    return NextResponse.json({ ok: true });
  }

  const startedAt = Number(body._t);
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < FORM_MIN_MS) {
    return NextResponse.json({ ok: true });
  }

  const name = clean(body.name, 120);
  const email = (clean(body.email, 160) || '').toLowerCase();
  const phone = clean(body.phone, 24);
  const company = clean(body.company, 140);
  const message = multiline(body.message, 2000);

  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'Tell us who to reply to.' }, { status: 400 });
  }
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'That email address does not look right.' }, { status: 400 });
  }
  if (phone && !/^[+]?[\d\s().-]{7,24}$/.test(phone)) {
    return NextResponse.json({ error: 'Use digits, spaces or a leading + for the phone number.' }, { status: 400 });
  }

  const intent = (LEAD_INTENTS as readonly string[]).includes(String(body.intent))
    ? (body.intent as LeadIntent)
    : DEFAULT_LEAD_INTENT;

  const attribution = clean(body.attribution, 500) || 'direct · context unavailable';
  const page = clean(body.page, 200);
  const receivedAt = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }) + ' IST';

  const enquiry: WebsiteEnquiry = {
    name,
    email,
    phone,
    company,
    message,
    intent,
    attribution,
    receivedAt,
  };

  try {
    await prisma.lead.create({
      data: {
        name,
        email,
        phone: phone || null,
        company: company || null,
        source: `${leadSource(intent)}${page ? `:${page}` : ''}`,
        status: 'new',
        score: scoreLead({ email, phone, company, message }),
        notes: [
          `Website enquiry — ${intent}`,
          `Received: ${receivedAt}`,
          `Attribution: ${attribution}`,
          message ? `Message: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    });
  } catch (error) {
    console.error('[enquiries] store failed', error);
    return NextResponse.json({ error: 'Could not save the enquiry. Please email us.' }, { status: 500 });
  }

  if (isEmailConfigured()) {
    const notifyTo = process.env.LEAD_NOTIFY_EMAIL || 'yurekhsolutions@gmail.com';
    const subject = `New AINOS enquiry — ${intent}${company ? ` — ${company}` : ''}`;

    // Neither mail may fail the request: the lead is already stored.
    void sendEmail({
      to: notifyTo,
      subject,
      html: enquiryNotificationEmail({
        ...enquiry,
        name: escapeHtml(enquiry.name),
        email: escapeHtml(enquiry.email),
        phone: enquiry.phone ? escapeHtml(enquiry.phone) : undefined,
        company: enquiry.company ? escapeHtml(enquiry.company) : undefined,
        message: enquiry.message ? escapeHtml(enquiry.message) : undefined,
        intent: escapeHtml(enquiry.intent),
        attribution: escapeHtml(enquiry.attribution),
        receivedAt: escapeHtml(enquiry.receivedAt),
      }),
    }).catch((error) => console.error('[enquiries] notify failed', error));

    void sendEmail({
      to: email,
      subject: 'We have your AINOS enquiry',
      html: enquiryReceiptEmail({ ...enquiry, name: escapeHtml(enquiry.name.split(' ')[0] || enquiry.name) }),
    }).catch((error) => console.error('[enquiries] receipt failed', error));
  } else {
    console.warn('[enquiries] email transport not configured — lead stored but nobody was notified');
  }

  return NextResponse.json({ ok: true });
}
