/**
 * The intents a public form may submit.
 *
 * Kept as an allowlist because the value lands in an email subject line and in
 * the CRM `source` column. Anything outside it is rejected rather than passed
 * through, so a scripted post cannot inject a line break into a header.
 */
export const LEAD_INTENTS = [
  'Product walkthrough',
  'Pricing question',
  'Account support',
  'Security or data request',
  'Partnership or resale',
  'Something else',
] as const;

export type LeadIntent = (typeof LEAD_INTENTS)[number];

export const DEFAULT_LEAD_INTENT: LeadIntent = 'Product walkthrough';

/** Shorter labels for the select control; the stored value is the full intent. */
export const LEAD_INTENT_OPTIONS: { value: LeadIntent; label: string }[] = [
  { value: 'Product walkthrough', label: 'See AINOS working on my business' },
  { value: 'Pricing question', label: 'Question about plans and credits' },
  { value: 'Account support', label: 'Help with an existing account' },
  { value: 'Security or data request', label: 'Security, data or compliance' },
  { value: 'Partnership or resale', label: 'Partnership or reselling' },
  { value: 'Something else', label: 'Something else' },
];

/** Where a lead came from, so the CRM can filter the website out of the manual entries. */
export function leadSource(intent: LeadIntent): string {
  return `website:${intent.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

/**
 * A score the sales list can sort on without opening the note.
 * A phone number plus a company name is the strongest availability signal a
 * public form ever yields, so it carries the most weight.
 */
export function scoreLead(input: { email: string; phone?: string; company?: string; message?: string }): number {
  let score = 20;
  if (input.email) score += 20;
  if (input.phone) score += 25;
  if (input.company) score += 15;
  if ((input.message || '').length > 60) score += 15;
  return Math.min(score, 100);
}
