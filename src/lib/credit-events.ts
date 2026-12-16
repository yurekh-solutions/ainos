// Client-side credit wallet notifications. Any page that charges the wallet
// dispatches this event after the server confirms the deduction so the top-bar
// balance pill updates immediately — no reload needed.

export const CREDITS_CHANGED_EVENT = 'ainos:credits-changed';

export interface CreditsChangedDetail {
  /** New wallet balance when the caller already knows it; omit to refetch. */
  balance?: number;
  /** Credits just spent, shown as a short "-25" pulse on the pill. */
  spent?: number;
}

export function notifyCreditsChanged(detail: CreditsChangedDetail = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CreditsChangedDetail>(CREDITS_CHANGED_EVENT, { detail }));
}
