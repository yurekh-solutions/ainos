'use client';

import { useEffect } from 'react';
import { captureLeadContext } from '@/lib/lead-context';

/**
 * Records where a visit came from, on every page rather than only on the page
 * that holds a form. A visitor who lands on /pricing from a Google result and
 * then submits from /contact should still be attributed to pricing.
 *
 * Writes to sessionStorage only — no request leaves the browser.
 */
export function LeadContextTracker() {
  useEffect(() => {
    captureLeadContext();
  }, []);

  return null;
}
