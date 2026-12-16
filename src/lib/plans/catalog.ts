import type { Vertical } from '@/lib/verticals';

/**
 * PLAN / QUOTA CATALOG — the single source of truth for what each plan tier
 * includes inside every AINOS workspace.
 *
 * Three layers, one rule ("one meter per action"):
 *   1. Door   — can the company open the workspace?            (entitlements)
 *   2. Fuel   — credits wallet, charged only by credit actions (credits)
 *   3. Meter  — monthly allowance or current-state cap          (this catalog)
 *
 * Tier meaning:
 *   trial    — 14-day full-suite trial (generous but capped)
 *   basic / standard / premium — paid WorkspaceSubscription editions (1/2/3)
 *   suite    — paid AINOS One bundle (full suite)
 *   legacy   — pre-à-la-carte companies (aLaCarteEnabled = false): never broken
 *
 * A `null` limit means unlimited. Quota metrics are counted per billing period
 * (anchored on the subscription start day, so resets need no cron). State
 * metrics are counted from live rows (connected websites, employees, ...).
 * Client-safe: no prisma / server imports here.
 */

export type VerticalKey = Vertical['key'];

export type MeterKind = 'quota' | 'state' | 'credits' | 'unlimited';

export type QuotaTier = 'trial' | 'basic' | 'standard' | 'premium' | 'suite' | 'legacy';

export type WorkspaceEditionTier = 'basic' | 'standard' | 'premium';

export interface MetricDef {
  /** Stable key stored in UsageCounter.metric / Company.quotaOverrides. */
  metric: string;
  vertical: VerticalKey;
  /** Human label shown in the usage panel and error messages. */
  label: string;
  /** Singular/plural unit, e.g. "caption", "email". */
  unit: string;
  /** quota = counted per billing period; state = counted from live rows. */
  meter: 'quota' | 'state';
  /** Monthly limit (or state cap) per tier; null = unlimited. */
  limits: Record<QuotaTier, number | null>;
}

export interface ActionDef {
  key: string;
  vertical: VerticalKey;
  label: string;
  meter: MeterKind;
  /** Required for quota/state meters — points into METRICS. */
  metric?: string;
  /** Required for credits meters — points into TOOL_CREDIT_COSTS. */
  creditKey?: string;
}

const LIMITS = (trial: number | null, basic: number | null, standard: number | null, premium: number | null, suite: number | null, legacy: number | null): Record<QuotaTier, number | null> => ({
  trial,
  basic,
  standard,
  premium,
  suite,
  legacy,
});

export const METRICS: Record<string, MetricDef> = {
  // ── Marketing ──────────────────────────────────────────────
  'marketing.caption': {
    metric: 'marketing.caption',
    vertical: 'marketing',
    label: 'Social media captions',
    unit: 'caption',
    meter: 'quota',
    limits: LIMITS(50, 1000, 5000, null, null, 5000),
  },
  'marketing.email_sent': {
    metric: 'marketing.email_sent',
    vertical: 'marketing',
    label: 'Campaign emails sent',
    unit: 'email',
    meter: 'quota',
    limits: LIMITS(20, 100, 1000, 5000, 20000, 1000),
  },
  'marketing.websites': {
    metric: 'marketing.websites',
    vertical: 'marketing',
    label: 'Connected websites (blog agent)',
    unit: 'website',
    meter: 'state',
    limits: LIMITS(1, 1, 3, 10, 25, 3),
  },
  // ── CRM ────────────────────────────────────────────────────
  'crm.leads': {
    metric: 'crm.leads',
    vertical: 'crm',
    label: 'Leads created',
    unit: 'lead',
    meter: 'quota',
    limits: LIMITS(50, 1000, 5000, null, null, 5000),
  },
  // ── Supply Chain ───────────────────────────────────────────
  'supply.purchase_orders': {
    metric: 'supply.purchase_orders',
    vertical: 'supply',
    label: 'Purchase orders',
    unit: 'order',
    meter: 'quota',
    limits: LIMITS(20, 300, 1500, null, null, 1500),
  },
  // ── People ─────────────────────────────────────────────────
  'people.employees': {
    metric: 'people.employees',
    vertical: 'people',
    label: 'Employees on record',
    unit: 'employee',
    meter: 'state',
    limits: LIMITS(5, 50, 200, null, null, 200),
  },
  // ── Support ────────────────────────────────────────────────
  'support.tickets': {
    metric: 'support.tickets',
    vertical: 'support',
    label: 'Support tickets',
    unit: 'ticket',
    meter: 'quota',
    limits: LIMITS(50, 1000, 5000, null, null, 5000),
  },
  // ── Workspace ──────────────────────────────────────────────
  'workspace.projects': {
    metric: 'workspace.projects',
    vertical: 'workspace',
    label: 'Projects',
    unit: 'project',
    meter: 'state',
    limits: LIMITS(2, 10, 50, null, null, 50),
  },
  // ── Finance ────────────────────────────────────────────────
  'finance.invoices': {
    metric: 'finance.invoices',
    vertical: 'finance',
    label: 'Invoices created',
    unit: 'invoice',
    meter: 'quota',
    limits: LIMITS(30, 300, 2000, null, null, 2000),
  },
  // ── Accounting (billing vertical) ──────────────────────────
  'billing.journal_entries': {
    metric: 'billing.journal_entries',
    vertical: 'billing',
    label: 'Journal entries posted',
    unit: 'entry',
    meter: 'quota',
    limits: LIMITS(50, 500, 2500, null, null, 2500),
  },
  // ── eCommerce ──────────────────────────────────────────────
  'ecommerce.stores': {
    metric: 'ecommerce.stores',
    vertical: 'ecommerce',
    label: 'Online stores',
    unit: 'store',
    meter: 'state',
    limits: LIMITS(1, 1, 3, 10, 25, 3),
  },
  // ── POS ────────────────────────────────────────────────────
  'pos.orders': {
    metric: 'pos.orders',
    vertical: 'pos',
    label: 'POS orders',
    unit: 'order',
    meter: 'quota',
    limits: LIMITS(100, 1000, 10000, null, null, 10000),
  },
  // ── Manufacturing ──────────────────────────────────────────
  'manufacturing.jobs': {
    metric: 'manufacturing.jobs',
    vertical: 'manufacturing',
    label: 'Production / BOM records',
    unit: 'record',
    meter: 'quota',
    limits: LIMITS(20, 200, 1000, null, null, 1000),
  },
  // ── Operations ─────────────────────────────────────────────
  'operations.field_jobs': {
    metric: 'operations.field_jobs',
    vertical: 'operations',
    label: 'Field service jobs',
    unit: 'job',
    meter: 'quota',
    limits: LIMITS(20, 300, 1500, null, null, 1500),
  },
};

export const ACTIONS: Record<string, ActionDef> = {
  // ── Marketing ──────────────────────────────────────────────
  'marketing.caption_generate': {
    key: 'marketing.caption_generate',
    vertical: 'marketing',
    label: 'Generate social captions',
    meter: 'quota',
    metric: 'marketing.caption',
  },
  'marketing.email_send': {
    key: 'marketing.email_send',
    vertical: 'marketing',
    label: 'Send email campaign',
    meter: 'quota',
    metric: 'marketing.email_sent',
  },
  'marketing.website_connect': {
    key: 'marketing.website_connect',
    vertical: 'marketing',
    label: 'Connect a website',
    meter: 'state',
    metric: 'marketing.websites',
  },
  'marketing.invitation_download': {
    key: 'marketing.invitation_download',
    vertical: 'marketing',
    label: 'Download invitations',
    meter: 'unlimited',
  },
  // ── CRM ────────────────────────────────────────────────────
  'crm.lead_create': {
    key: 'crm.lead_create',
    vertical: 'crm',
    label: 'Create lead',
    meter: 'quota',
    metric: 'crm.leads',
  },
  // ── Supply Chain ───────────────────────────────────────────
  'supply.purchase_order_create': {
    key: 'supply.purchase_order_create',
    vertical: 'supply',
    label: 'Create purchase order',
    meter: 'quota',
    metric: 'supply.purchase_orders',
  },
  // ── People ─────────────────────────────────────────────────
  'people.employee_add': {
    key: 'people.employee_add',
    vertical: 'people',
    label: 'Add employee',
    meter: 'state',
    metric: 'people.employees',
  },
  // ── Support ────────────────────────────────────────────────
  'support.ticket_create': {
    key: 'support.ticket_create',
    vertical: 'support',
    label: 'Create support ticket',
    meter: 'quota',
    metric: 'support.tickets',
  },
  // ── Workspace ──────────────────────────────────────────────
  'workspace.project_create': {
    key: 'workspace.project_create',
    vertical: 'workspace',
    label: 'Create project',
    meter: 'state',
    metric: 'workspace.projects',
  },
  // ── Finance ────────────────────────────────────────────────
  'finance.invoice_create': {
    key: 'finance.invoice_create',
    vertical: 'finance',
    label: 'Create invoice',
    meter: 'quota',
    metric: 'finance.invoices',
  },
  // ── Accounting ─────────────────────────────────────────────
  'billing.journal_entry_create': {
    key: 'billing.journal_entry_create',
    vertical: 'billing',
    label: 'Post journal entry',
    meter: 'quota',
    metric: 'billing.journal_entries',
  },
  // ── eCommerce ──────────────────────────────────────────────
  'ecommerce.store_connect': {
    key: 'ecommerce.store_connect',
    vertical: 'ecommerce',
    label: 'Create online store',
    meter: 'state',
    metric: 'ecommerce.stores',
  },
  // ── POS ────────────────────────────────────────────────────
  'pos.order_create': {
    key: 'pos.order_create',
    vertical: 'pos',
    label: 'Create POS order',
    meter: 'quota',
    metric: 'pos.orders',
  },
  // ── Manufacturing ──────────────────────────────────────────
  'manufacturing.job_create': {
    key: 'manufacturing.job_create',
    vertical: 'manufacturing',
    label: 'Create manufacturing record',
    meter: 'quota',
    metric: 'manufacturing.jobs',
  },
  // ── Operations ─────────────────────────────────────────────
  'operations.job_create': {
    key: 'operations.job_create',
    vertical: 'operations',
    label: 'Create field service job',
    meter: 'quota',
    metric: 'operations.field_jobs',
  },
};

export function getMetric(metric: string): MetricDef | null {
  return METRICS[metric] ?? null;
}

export function getAction(actionKey: string): ActionDef | null {
  return ACTIONS[actionKey] ?? null;
}

export function metricsForVertical(vertical: VerticalKey): MetricDef[] {
  return Object.values(METRICS).filter((m) => m.vertical === vertical);
}

// ── Tier helpers ─────────────────────────────────────────────

export function tierFromEdition(edition: number | null | undefined): WorkspaceEditionTier {
  if (edition === 3) return 'premium';
  if (edition === 2) return 'standard';
  return 'basic';
}

/** Monthly credit grant added to the wallet for any paid workspace tier. */
export const WORKSPACE_MONTHLY_CREDITS: Record<WorkspaceEditionTier, number> = {
  basic: 3000,
  standard: 3000,
  premium: 3000,
};

/** Monthly credit grant added to the wallet for the paid AINOS One suite. */
export const SUITE_MONTHLY_CREDITS = 3000;

export function creditsForWorkspaceTier(tier: QuotaTier): number {
  if (tier === 'basic') return WORKSPACE_MONTHLY_CREDITS.basic;
  if (tier === 'standard') return WORKSPACE_MONTHLY_CREDITS.standard;
  if (tier === 'premium') return WORKSPACE_MONTHLY_CREDITS.premium;
  if (tier === 'suite') return SUITE_MONTHLY_CREDITS;
  return 0;
}

// ── Billing period math ──────────────────────────────────────
// Anchored on the subscription's start day (UTC), clamped to month length.
// No anchor → calendar month. The period key is the ISO date of the period
// start, so a new period naturally reads a fresh UsageCounter row (no cron).

export interface BillingPeriod {
  /** YYYY-MM-DD of the period start. */
  key: string;
  start: Date;
  /** When the allowance resets (start of the next period). */
  resetsAt: Date;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function anchoredDay(anchor: Date, year: number, month: number): Date {
  const day = anchor.getUTCDate();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, daysInMonth)));
}

export function periodFor(anchor: Date | null | undefined, now: Date = new Date()): BillingPeriod {
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth();

  if (!anchor) {
    const start = new Date(Date.UTC(year, month, 1));
    const next = new Date(Date.UTC(year, month + 1, 1));
    return { key: isoDay(start), start, resetsAt: next };
  }

  let start = anchoredDay(anchor, year, month);
  if (start.getTime() > now.getTime()) {
    month -= 1;
    if (month < 0) {
      month = 11;
      year -= 1;
    }
    start = anchoredDay(anchor, year, month);
  }
  let nextMonth = month + 1;
  let nextYear = year;
  if (nextMonth > 11) {
    nextMonth = 0;
    nextYear += 1;
  }
  const resetsAt = anchoredDay(anchor, nextYear, nextMonth);
  return { key: isoDay(start), start, resetsAt };
}
