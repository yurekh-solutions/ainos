/**
 * Event reporting for the marketing pages.
 *
 * GA4 is the destination when it is configured. When it is not, calls are
 * dropped rather than queued: the pages must never carry a first-party analytics
 * pipeline that grows unbounded on a site with no console reading it. Lead
 * attribution is handled separately in `lead-context.ts` and travels inside the
 * form payload, so it does not depend on this file.
 */

type EventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(name: string, params: EventParams = {}): void {
  if (typeof window === 'undefined') return;
  try {
    window.gtag?.('event', name, params);
  } catch {
    /* A blocked tag must not break the button the visitor just pressed. */
  }
}

/** The moments that count as a lead or a step toward one. */
export const LEAD_EVENTS = {
  enquirySubmitted: 'enquiry_submit',
  walkthroughRequested: 'walkthrough_request',
  trialStarted: 'trial_start',
  ctaClicked: 'cta_click',
  newsletterJoined: 'newsletter_join',
  whatsappOpened: 'whatsapp_open',
  mailtoOpened: 'mailto_open',
  // A dialler opening is the strongest intent signal on the site: nobody taps a
  // phone number browsing idly. `place` says which surface sent them, so the
  // footer, the contact page and the mobile bar can be compared.
  callStarted: 'call_start',
} as const;
