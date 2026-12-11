'use client';

/**
 * First-party lead attribution.
 *
 * A lead that arrives from "GST billing software India" on Google and a lead
 * that arrives from a LinkedIn comment need different follow-up, and the search
 * console cannot tell them apart once the visitor fills a form. This module
 * records where the enquiry came from in the visitor's own session and ships it
 * inside the form payload, so attribution survives an ad blocker, a missing
 * analytics tag, or a visitor who never consented to anything.
 *
 * Nothing is sent anywhere on page load. The context is read at submit time.
 */

const SESSION_KEY = 'ainos:lead-context';
const FIRST_SEEN_KEY = 'ainos:first-seen';

export interface LeadContext {
  /** Path of the page where the session started, e.g. "/pricing". */
  landingPage: string;
  /** Full URL of the page that linked here, empty for a direct visit. */
  referrer: string;
  /** Domain of the referrer, kept separately because it is what a human scans. */
  referrerHost: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  /** Coarse device signal from the viewport, not a fingerprint. */
  device: 'mobile' | 'tablet' | 'desktop';
  locale: string;
  timezone: string;
  /** When this browser first reached the site, used to spot a returning visitor. */
  firstSeen: string;
  /** How many public pages this session has looked at. */
  touches: number;
}

function readParams(): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  try {
    const search = new URLSearchParams(window.location.search);
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
      const value = search.get(key);
      if (value) out[key] = value.slice(0, 120);
    }
  } catch {
    /* A malformed query string is not worth throwing over. */
  }
  return out;
}

function deviceKind(): LeadContext['device'] {
  const width = window.innerWidth || 0;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function firstSeenAt(): string {
  try {
    const stored = window.localStorage.getItem(FIRST_SEEN_KEY);
    if (stored) return stored;
    const now = new Date().toISOString();
    window.localStorage.setItem(FIRST_SEEN_KEY, now);
    return now;
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Called once when a public page mounts. UTM parameters always overwrite, since
 * a fresh campaign link is a stronger signal than the one stored earlier; the
 * referrer is only written when the session has none.
 */
export function captureLeadContext(): void {
  if (typeof window === 'undefined') return;
  try {
    const previous = getLeadContext();
    const params = readParams();
    const referrer = document.referrer || '';
    let host = '';
    try {
      host = referrer ? new URL(referrer).host : '';
    } catch {
      host = '';
    }

    const next: LeadContext = {
      landingPage: previous?.landingPage || window.location.pathname,
      referrer: previous?.referrer || referrer,
      referrerHost: previous?.referrerHost || host,
      utmSource: params.utm_source ?? previous?.utmSource,
      utmMedium: params.utm_medium ?? previous?.utmMedium,
      utmCampaign: params.utm_campaign ?? previous?.utmCampaign,
      utmTerm: params.utm_term ?? previous?.utmTerm,
      utmContent: params.utm_content ?? previous?.utmContent,
      device: deviceKind(),
      locale: navigator.language || 'en-IN',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown',
      firstSeen: previous?.firstSeen || firstSeenAt(),
      touches: (previous?.touches || 0) + 1,
    };

    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch {
    /* Private browsing can refuse storage; the lead still matters without it. */
  }
}

export function getLeadContext(): LeadContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as LeadContext) : null;
  } catch {
    return null;
  }
}

/**
 * One readable line for the notification email and the CRM note:
 * "google / organic · from /pricing · Mumbai · desktop".
 */
export function describeLeadContext(): string {
  const c = getLeadContext();
  if (!c) return 'direct · context unavailable';
  const source = c.utmSource || (c.referrerHost ? `referral: ${c.referrerHost}` : 'direct');
  const medium = c.utmMedium || (c.referrerHost ? 'referral' : 'none');
  const campaign = c.utmCampaign ? ` · campaign ${c.utmCampaign}` : '';
  const returning = c.firstSeen && c.firstSeen.slice(0, 10) !== new Date().toISOString().slice(0, 10) ? ' · returning' : '';
  return `${source} / ${medium}${campaign} · landed on ${c.landingPage} · ${c.timezone} · ${c.device} · ${c.touches} page view(s)${returning}`;
}
