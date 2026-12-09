/**
 * WORKSPACE PRICING — pure, client-safe catalog (NO server imports).
 *
 * Kept separate from @/lib/workspace-subscriptions (which imports Prisma) so
 * client components (dashboard tiles, pricing pages) can render prices without
 * pulling the DB layer into the browser bundle. The ledger re-uses these exact
 * helpers, so there is a single source of truth for workspace prices.
 */

export type WorkspaceCycle = 'monthly' | 'annual';

export interface WorkspaceOffering {
  /** Vertical key from @/lib/verticals — the thing the entitlement engine gates on. */
  key: string;
  label: string;
  /** USD per seat, per month — the international price point. */
  monthlyUsd: number;
  /** India price point in ₹ per seat, per month — set per market, never FX-converted. */
  monthlyInr: number;
}

/** Billing currency for the whole à-la-carte workspace menu. */
export const WORKSPACE_CURRENCY = 'USD';

/** Annual = 10 months charged (2 months free), mirroring the module/tool plans. */
export const ANNUAL_MONTHS_CHARGED = 10;

/** Curated workspace menu. Every key MUST be a real vertical key.
 *
 * India price points follow the local market (Zoho Books ₹749–₹2,999 per org,
 * Zoho CRM ₹800+ per user, Vyapar ₹3,399+ per YEAR), so the entry rungs stay
 * reachable for Indian SMBs while AINOS One (₹3,999 flat for the whole team)
 * remains the better deal from roughly four seats upwards.
 */
export const WORKSPACE_OFFERINGS: WorkspaceOffering[] = [
  { key: 'crm', label: 'AINOS CRM', monthlyUsd: 29, monthlyInr: 999 },
  { key: 'supply', label: 'AINOS Supply Chain', monthlyUsd: 25, monthlyInr: 799 },
  { key: 'people', label: 'AINOS People', monthlyUsd: 20, monthlyInr: 799 },
  { key: 'support', label: 'AINOS Support', monthlyUsd: 18, monthlyInr: 599 },
  { key: 'workspace', label: 'AINOS Workspace', monthlyUsd: 15, monthlyInr: 499 },
  { key: 'finance', label: 'AINOS Finance', monthlyUsd: 39, monthlyInr: 1299 },
  { key: 'billing', label: 'AINOS Accounting', monthlyUsd: 29, monthlyInr: 999 },
  // Launch offer (temporary): Marketing sells for ₹1 so the whole module can be
  // tried end to end. List price to restore: monthlyUsd 45 / monthlyInr 1499.
  { key: 'marketing', label: 'AINOS Marketing', monthlyUsd: 1, monthlyInr: 1 },
  { key: 'ecommerce', label: 'AINOS eCommerce', monthlyUsd: 29, monthlyInr: 999 },
  { key: 'pos', label: 'AINOS Point of Sale', monthlyUsd: 15, monthlyInr: 499 },
  { key: 'manufacturing', label: 'AINOS Manufacturing', monthlyUsd: 32, monthlyInr: 1499 },
  { key: 'operations', label: 'AINOS Operations', monthlyUsd: 22, monthlyInr: 599 },
];

export function getWorkspaceOffering(key: string): WorkspaceOffering | null {
  return WORKSPACE_OFFERINGS.find((o) => o.key === key) ?? null;
}

/**
 * One-line blurb per tool, shown on the workspace pricing page. Keyed by the
 * tool's NAV href so it stays in sync with navigation without touching it.
 */
export const WORKSPACE_TOOL_BLURBS: Record<string, string> = {
  // CRM
  '/crm/leads': 'Capture, qualify and nurture leads.',
  '/crm/deals': 'Track pipelines and close faster.',
  '/crm/contacts': 'One place for every relationship.',
  '/crm/follow-ups': 'Never miss a customer touchpoint.',
  // Supply Chain
  '/inventory/stock': 'Manage your inventory in real time.',
  '/inventory/orders': 'Create and track purchase orders.',
  '/inventory/sales-orders': 'Handle customer orders smoothly.',
  '/inventory/vendors': 'Manage suppliers and vendors.',
  '/inventory/warehouses': 'Track warehouse operations.',
  // People
  '/hr/employees': 'Your complete employee directory.',
  '/hr/attendance': 'Mark and review attendance.',
  '/planning': 'Shift and resource planning.',
  '/hr/leaves': 'Apply and approve time off.',
  '/hr/payroll': 'Run payroll, payslips and taxes.',
  '/hr/recruitment': 'Manage your hiring pipeline.',
  '/hr/timesheet': 'Log and review timesheets.',
  // Support
  '/support/helpdesk': 'Resolve tickets and queries.',
  '/support/knowledge-base': 'Self-serve articles and FAQs.',
  // Workspace
  '/projects': 'Plan, track and deliver work.',
  '/calendar': 'Shared schedule and events.',
  '/team': 'Organise teams and roles.',
  '/automations': 'Automate repetitive workflows.',
  '/reports': 'Dashboards across your work.',
  '/approvals': 'Route requests for sign-off.',
  '/compliance/documents': 'Store and track compliance docs.',
  // Finance
  '/invoices': 'Create and send GST invoices.',
  '/customers': 'Manage your customer records.',
  '/finance/expenses': 'Track business spending.',
  '/finance/reminders': 'Follow up on pending payments.',
  '/products': 'Catalogue products and pricing.',
  '/finance/quotes': 'Send quotations, win deals.',
  '/finance/purchase-orders': 'Raise and track purchase orders.',
  '/finance/challans': 'Generate delivery challans.',
  '/finance/tally': 'Export to Tally and Excel.',
  '/finance/templates': 'Design your invoice letterhead.',
  // Accounting
  '/finance/daybook': 'Your daily cash and bank book.',
  '/finance/reports': 'Profit, loss and financial reports.',
  '/finance/gst-reports': 'GST summaries and filings.',
  '/finance/recurring-invoices': 'Automate repeat billing.',
  '/finance/bank-accounts': 'Reconcile bank accounts.',
  '/finance/credit-notes': 'Issue credit notes.',
  '/finance/debit-notes': 'Issue debit notes.',
  // Marketing
  '/marketing/campaigns': 'Design and send email campaigns.',
  '/marketing/social-media': 'Plan and publish social posts.',
  '/marketing/seo': 'Rank higher with SEO insights.',
  '/marketing/blog': 'Generate blogs and content.',
  '/marketing/invitations': 'Send event invitations.',
  // eCommerce
  '/ecommerce/stores': 'Connect and run your stores.',
  '/ecommerce/products': 'Sync your product catalog.',
  '/ecommerce/orders': 'Track orders across channels.',
  '/ecommerce/customers': 'Manage store customers.',
  '/ecommerce/analytics': 'Sales and traffic insights.',
  '/ecommerce/coupons': 'Create discount coupons.',
  '/ecommerce/reviews': 'Monitor product reviews.',
  '/ecommerce/settings': 'Configure your storefront.',
  // Point of Sale
  '/pos/sessions': 'Open and close billing sessions.',
  '/pos/register': 'Fast counter billing.',
  '/pos/orders': 'View and manage orders.',
  '/pos/products': 'Set up menu and products.',
  '/pos/reports': 'Daily sales reports.',
  // Manufacturing
  '/manufacturing': 'Plan, produce and track jobs.',
  // Operations
  '/operations/field-service': 'Dispatch and track field jobs.',
  '/operations/maintenance': 'Schedule maintenance plans.',
  '/operations/fleet': 'Manage vehicles and trips.',
  '/operations/quality': 'Track quality checks.',
  '/operations/repair': 'Handle repair orders.',
  '/rental': 'Manage rentals and assets.',
};

/** Blurb for a tool href, with a safe fallback so a card is never empty. */
export function toolBlurb(href: string, label: string): string {
  return WORKSPACE_TOOL_BLURBS[href] ?? `Everything your team needs for ${label.toLowerCase()}.`;
}

export const MAX_WORKSPACE_SEATS = 500;

export function normWorkspaceSeats(n: number | undefined): number {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v) || v < 1) return 1;
  return Math.min(v, MAX_WORKSPACE_SEATS);
}

/** Monthly USD for a workspace, honouring seat count. */
export function workspaceMonthlyUsd(key: string, seats = 1): number {
  const offering = getWorkspaceOffering(key);
  if (!offering) return 0;
  return offering.monthlyUsd * normWorkspaceSeats(seats);
}

/** Amount charged, in cents (USD minor units), honouring the billing cycle and seat count. */
export function workspacePriceMinor(key: string, cycle: WorkspaceCycle, seats = 1): number {
  const monthly = workspaceMonthlyUsd(key, seats);
  const usd = cycle === 'annual' ? monthly * ANNUAL_MONTHS_CHARGED : monthly;
  return Math.round(usd * 100);
}

// ---- Market-aware pricing (India pays the INR price points; everywhere else USD) ----

export type WorkspaceCurrency = 'INR' | 'USD';

/** Currency a workspace is charged in for a market. */
export function workspaceCurrencyFor(country: string | null | undefined): WorkspaceCurrency {
  return country === 'IN' ? 'INR' : 'USD';
}

/** Monthly total for a workspace in the market's currency, honouring seat count. */
export function workspaceMonthlyForCountry(
  country: string | null | undefined,
  key: string,
  seats = 1,
): { currency: WorkspaceCurrency; monthly: number } {
  const offering = getWorkspaceOffering(key);
  if (!offering) return { currency: workspaceCurrencyFor(country), monthly: 0 };
  const n = normWorkspaceSeats(seats);
  if (workspaceCurrencyFor(country) === 'INR') {
    return { currency: 'INR', monthly: offering.monthlyInr * n };
  }
  return { currency: 'USD', monthly: offering.monthlyUsd * n };
}

/** Charge for a workspace in minor units (paise/cents) of the market's currency. */
export function workspaceChargeMinorForCountry(
  country: string | null | undefined,
  key: string,
  cycle: WorkspaceCycle,
  seats = 1,
): { currency: WorkspaceCurrency; minor: number } {
  const { currency, monthly } = workspaceMonthlyForCountry(country, key, seats);
  const total = cycle === 'annual' ? monthly * ANNUAL_MONTHS_CHARGED : monthly;
  return { currency, minor: Math.round(total * 100) };
}
