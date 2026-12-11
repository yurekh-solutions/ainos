'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Send } from 'lucide-react';
import { captureLeadContext, describeLeadContext } from '@/lib/lead-context';
import { LEAD_EVENTS, trackEvent } from '@/lib/track';
import { DEFAULT_LEAD_INTENT, LEAD_INTENT_OPTIONS, type LeadIntent } from '@/lib/lead-intents';

/**
 * The public enquiry form.
 *
 * Before this existed every "contact us" path on the marketing site was a
 * mailto: link, which silently loses most visitors — no mail client opens on a
 * phone, and nothing is recorded on our side. This posts to /api/enquiries,
 * writes a Lead row and sends both a notification and an acknowledgement.
 *
 * The hidden `website` input is a honeypot. Bots fill it, people never see it.
 * `_t` is when the form mounted; a submit inside a couple of seconds is a script.
 */

type Status = 'idle' | 'sending' | 'sent' | 'error';

const FIELD =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#7c3aed] focus:ring-2 focus:ring-purple-100';
const LABEL = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500';

export function LeadForm({
  intent = DEFAULT_LEAD_INTENT,
  title = 'Request a walkthrough',
  description = 'Tell us what you run and where it hurts. A person from the AINOS team replies within one working day.',
  submitLabel = 'Send enquiry',
  compact = false,
}: {
  intent?: LeadIntent;
  title?: string;
  description?: string;
  submitLabel?: string;
  compact?: boolean;
}) {
  const mountedAt = useRef(0);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    message: '',
    intent,
    website: '',
  });
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    mountedAt.current = Date.now();
    captureLeadContext();
  }, []);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    if (status === 'error') setStatus('idle');
  };

  const ready = useMemo(() => form.name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()), [form.name, form.email]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setError('');

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          company: form.company,
          message: form.message,
          intent: form.intent,
          website: form.website,
          _t: mountedAt.current,
          attribution: describeLeadContext(),
          page: typeof window === 'undefined' ? '' : window.location.pathname,
        }),
      });

      if (!res.ok) {
        const detail = await res.json().catch(() => ({}) as { error?: string });
        throw new Error(detail.error || 'Something went wrong on our side.');
      }

      trackEvent(LEAD_EVENTS.enquirySubmitted, { intent: form.intent, page: window.location.pathname });
      setStatus('sent');
    } catch (cause) {
      setStatus('error');
      setError(cause instanceof Error ? cause.message : 'Could not send that. Please try again.');
    }
  }

  if (status === 'sent') {
    return (
      <div className="rounded-3xl border border-green-100 bg-green-50/60 p-6 sm:p-7" role="status" aria-live="polite">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100">
          <Check className="h-6 w-6 text-green-700" />
        </span>
        <h3 className="mt-4 text-lg font-semibold text-gray-950">Received — thank you, {form.name.split(' ')[0]}.</h3>
        <p className="mt-2 text-sm leading-relaxed text-gray-700">
          A confirmation is on its way to <strong>{form.email}</strong>. The team has your details and replies within one
          working day. If it is urgent, reply to that email and it lands in the same inbox.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="relative rounded-3xl border border-purple-100 bg-white p-5 shadow-[0_18px_50px_-30px_rgba(76,29,149,0.45)] sm:p-7"
      aria-labelledby="lead-form-title"
    >
      <h3 id="lead-form-title" className="text-lg font-semibold text-gray-950">
        {title}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{description}</p>

      {/* Honeypot: hidden from people, attractive to scripts. */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0">
        <label htmlFor="zp-website">Leave this empty</label>
        <input id="zp-website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
      </div>

      <div className={compact ? 'mt-5 grid gap-4' : 'mt-5 grid gap-4 sm:grid-cols-2'}>
        <div>
          <label className={LABEL} htmlFor="lead-name">
            Your name *
          </label>
          <input id="lead-name" name="name" className={`${FIELD} mt-1.5`} placeholder="Neha Shah" autoComplete="name" required value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className={LABEL} htmlFor="lead-email">
            Work email *
          </label>
          <input id="lead-email" name="email" type="email" className={`${FIELD} mt-1.5`} placeholder="you@company.com" autoComplete="email" required value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label className={LABEL} htmlFor="lead-company">
            Company
          </label>
          <input id="lead-company" name="company" className={`${FIELD} mt-1.5`} placeholder="Shah Traders" autoComplete="organization" value={form.company} onChange={set('company')} />
        </div>
        <div>
          <label className={LABEL} htmlFor="lead-phone">
            Phone or WhatsApp
          </label>
          <input id="lead-phone" name="phone" type="tel" className={`${FIELD} mt-1.5`} placeholder="+91 98200 00000" autoComplete="tel" value={form.phone} onChange={set('phone')} />
        </div>
        <div className={compact ? '' : 'sm:col-span-2'}>
          <label className={LABEL} htmlFor="lead-intent">
            What do you need?
          </label>
          <select id="lead-intent" name="intent" className={`${FIELD} mt-1.5`} value={form.intent} onChange={set('intent')}>
            {LEAD_INTENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className={compact ? '' : 'sm:col-span-2'}>
          <label className={LABEL} htmlFor="lead-message">
            Anything specific?
          </label>
          <textarea
            id="lead-message"
            name="message"
            rows={compact ? 2 : 3}
            className={`${FIELD} mt-1.5 resize-y`}
            placeholder="The GST return and the stock report live in different tools right now…"
            value={form.message}
            onChange={set('message')}
          />
        </div>
      </div>

      {status === 'error' && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!ready || status === 'sending'}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4c1d95] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-900/20 transition-colors hover:bg-[#3b0f78] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
      >
        {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {status === 'sending' ? 'Sending…' : submitLabel}
      </button>

      <p className="mt-3 text-xs leading-relaxed text-gray-500">
        We use these details to answer you and nothing else. No newsletter, no sharing, no permanent cookie.
      </p>
    </form>
  );
}
