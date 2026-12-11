import { toolBySlugs } from '@/lib/seo-catalog';

/**
 * Contextual links from the blog into the tool pages.
 *
 * The blog is the only part of this site that earns search traffic on its own, and
 * until now it handed none of that to the product: every one of the 17 guides had
 * zero links to a /features page, so the 76 tool pages were reachable only from the
 * nav and footer. Google discounts site-wide links, which is the likeliest reason the
 * tool pages sit in the index as "Discovered — currently not indexed".
 *
 * Anchors are the live tool names from the SEO catalog so a rename cannot leave a
 * stale label behind, and paths are resolved through toolBySlugs so a slug that stops
 * existing drops the link instead of shipping a 404.
 */
export interface BlogToolLink {
  /** /features/<suite>/<tool> */
  path: string;
  /** One clause telling the reader what this tool does for the topic at hand. */
  note: string;
}

interface BlogToolBlock {
  /** Sentence that frames the list, written for the article rather than the product. */
  lead: string;
  links: BlogToolLink[];
}

const BLOCKS: Record<string, BlogToolBlock> = {
  'best-gst-billing-software-india-small-business-2026': {
    lead: 'Comparing billing tools is easier when you can see where each job actually happens. In AINOS the invoice, the return and the export are three views of the same record:',
    links: [
      { path: '/features/finance/invoices', note: 'tax split, HSN codes and PDF in one step' },
      { path: '/features/accounting/gst-reports', note: 'GSTR-1 and 3B built from the same invoices' },
      { path: '/features/finance/tally-export', note: 'move the ledger across without retyping it' },
      { path: '/features/point-of-sale/register', note: 'counter sales post to the same GST ledger' },
    ],
  },
  'gst-invoice-format-india-fields-checklist': {
    lead: 'Every field on the checklist has a place where AINOS fills it in, so a compliant invoice is the default rather than a review step:',
    links: [
      { path: '/features/finance/invoices', note: 'CGST, SGST and IGST split automatically' },
      { path: '/features/finance/invoice-design', note: 'logo, footer and template per business' },
      { path: '/features/finance/quotations', note: 'convert an approved quote without re-entering lines' },
    ],
  },
  'e-invoicing-irn-india-who-must-generate': {
    lead: 'An IRN is only useful if the invoice that produced it and the return that reports it agree. That is one chain, not three tools:',
    links: [
      { path: '/features/finance/invoices', note: 'IRN and ACK status held against each invoice' },
      { path: '/features/finance/invoice-design', note: 'the printed copy carries the QR and IRN' },
      { path: '/features/accounting/gst-reports', note: 'the same invoices feed GSTR-1' },
    ],
  },
  'gstr-2b-input-tax-credit-mismatch-fix': {
    lead: 'A mismatch is always a purchase-side problem, so the fix lives where purchases are recorded:',
    links: [
      { path: '/features/accounting/gst-reports', note: '2B against books, line by line' },
      { path: '/features/finance/purchase-orders', note: 'the supplier document behind each credit claim' },
      { path: '/features/finance/invoices', note: 'outward side, so both halves reconcile' },
    ],
  },
  'gst-return-due-dates-late-fees-2026': {
    lead: 'Dates only work when something watches the calendar for you. These are the screens that carry the filing deadline:',
    links: [
      { path: '/features/accounting/gst-reports', note: 'returns ready before the due date' },
      { path: '/features/workspace/compliance', note: 'statutory deadlines with owners' },
      { path: '/features/finance/invoices', note: 'the sales data each return is built from' },
    ],
  },
  'invoice-to-cash-collect-payments-faster': {
    lead: 'Collection is a sequence, and each step below is where the days come off:',
    links: [
      { path: '/features/finance/invoices', note: 'send with a due date already attached' },
      { path: '/features/finance/payment-reminders', note: 'chases go out without anyone asking' },
      { path: '/features/accounting/bank-accounts', note: 'receipts land against the open invoice' },
    ],
  },
  'inventory-management-small-business-india-reorder-dead-stock': {
    lead: 'Reorder points and dead stock are the same problem seen from two ends of the warehouse:',
    links: [
      { path: '/features/supply-chain/stock', note: 'live quantity per warehouse' },
      { path: '/features/supply-chain/vendors', note: 'who supplies what, and at what price' },
      { path: '/features/finance/purchase-orders', note: 'reorder raises the purchase itself' },
    ],
  },
  'crm-small-business-india-what-to-track': {
    lead: 'The fields worth tracking are the ones that already exist once the pipeline is set up properly:',
    links: [
      { path: '/features/crm/leads', note: 'source, owner and age on every lead' },
      { path: '/features/crm/deals', note: 'stage and value, so the forecast is real' },
      { path: '/features/crm/contacts', note: 'the person behind the deal' },
      { path: '/features/crm/follow-ups', note: 'the next action, dated' },
    ],
  },
  'pf-esi-pt-tds-salary-compliance-india-sme': {
    lead: 'Each of these has its own threshold and its own filing date. They run off one attendance and salary record:',
    links: [
      { path: '/features/people/payroll', note: 'PF, ESI and PT deducted at source' },
      { path: '/features/people/attendance', note: 'the input every statutory deduction depends on' },
      { path: '/features/workspace/compliance', note: 'filings tracked with due dates' },
    ],
  },
  'hr-payroll-compliance-checklist-india-sme': {
    lead: 'A checklist is only worth keeping if the system enforces it. These screens cover the items above:',
    links: [
      { path: '/features/people/payroll', note: 'salary structure and TDS in the same run' },
      { path: '/features/people/attendance', note: 'proof of the hours payroll pays for' },
      { path: '/features/people/time-off', note: 'leave balances carried correctly' },
      { path: '/features/workspace/compliance', note: 'the statutory calendar, with owners' },
    ],
  },
  'tally-to-cloud-erp-migration-guide': {
    lead: 'Migration is not a single import. These are the places where old Tally data has to land intact:',
    links: [
      { path: '/features/finance/tally-export', note: 'move the ledger without retyping it' },
      { path: '/features/accounting/daybook', note: 'daily transactions, dated and balanced' },
      { path: '/features/accounting/profit-reports', note: 'the P&L that has to match the old one' },
    ],
  },
  'whatsapp-business-api-india-smb-guide': {
    lead: 'The API is only worth setting up if there is something worth sending. These are the triggers:',
    links: [
      { path: '/features/finance/payment-reminders', note: 'an overdue invoice, messaged on time' },
      { path: '/features/marketing/social-media', note: 'campaigns across WhatsApp and the rest' },
      { path: '/features/support/helpdesk', note: 'one thread per customer, not per channel' },
    ],
  },
  'digital-marketing-strategies-small-business-2026': {
    lead: 'Strategy fails on execution time. These are the screens where the plan actually gets sent:',
    links: [
      { path: '/features/marketing/email-campaigns', note: 'segments, sends and open rates' },
      { path: '/features/marketing/social-media', note: 'a queue instead of daily improvisation' },
      { path: '/features/marketing/invitations', note: 'events with RSVPs attached' },
    ],
  },
  'google-business-profile-local-business-setup': {
    lead: 'A profile pulls people in; the next two screens decide whether the enquiry survives the visit:',
    links: [
      { path: '/features/marketing/seo-platform', note: 'local pages that rank alongside the profile' },
      { path: '/features/crm/leads', note: 'calls and form fills land with a source' },
    ],
  },
  'how-to-rank-on-google-2026-seo-aeo-guide': {
    lead: 'The guide describes the work; these are the screens the work gets done in:',
    links: [
      { path: '/features/marketing/seo-platform', note: 'audit, keywords and tracking in one place' },
      { path: '/features/marketing/blog-content', note: 'the publishing side of the plan' },
      { path: '/features/marketing/social-media', note: 'distribution for what you publish' },
    ],
  },
  'aeo-geo-get-cited-by-ai-answers': {
    lead: 'Answer-engine visibility is mostly a publishing problem, so it starts with the tools that produce the pages:',
    links: [
      { path: '/features/marketing/seo-platform', note: 'find the questions worth answering' },
      { path: '/features/marketing/blog-content', note: 'publish the pages that get quoted' },
    ],
  },
  'ai-automation-for-small-business-2026-guide': {
    lead: 'Automation pays back fastest where a person currently copies data between systems. Start here:',
    links: [
      { path: '/features/workspace/automations', note: 'triggers across every suite' },
      { path: '/features/ai-studio/invoice-extractor', note: 'a PDF becomes an entered bill' },
      { path: '/features/ai-studio/lead-scoring', note: 'who to call first, decided on data' },
      { path: '/features/ai-studio/ai-assistant', note: 'ask the records a question in plain language' },
    ],
  },
};

/**
 * Resolves a `/features/<suite>/<tool>` path against the live SEO catalog.
 * Returns null when the tool no longer exists, so a rename drops the link instead
 * of shipping an anchor that 404s.
 */
function resolveTool(path: string) {
  const parts = path.split('/').filter(Boolean); // ['features', suite, tool]
  if (parts.length !== 3 || parts[0] !== 'features') return null;
  return toolBySlugs(parts[1], parts[2]) ?? null;
}

/**
 * Markdown for the block, or null when the post has no mapping or every path in it
 * has stopped resolving. Called from the article renderer, which injects it mid-body.
 */
export function blogToolLinksMarkdown(slug: string): string | null {
  const block = BLOCKS[slug];
  if (!block) return null;

  const lines = block.links
    .map((link) => {
      const found = resolveTool(link.path);
      if (!found) return null;
      return `- [${found.tool.name}](${link.path}) — ${link.note}`;
    })
    .filter((line): line is string => line !== null);

  if (lines.length === 0) return null;

  return `\n### Where this runs in AINOS\n\n${block.lead}\n\n${lines.join('\n')}\n`;
}

export interface BlogToolMention {
  path: string;
  name: string;
}

/**
 * Tools a post promotes, already resolved. Used for the article body list and for the
 * BlogPosting `mentions` field, so neither can drift from the other.
 */
export function blogToolMentions(slug: string): BlogToolMention[] {
  return (BLOCKS[slug]?.links ?? [])
    .map((l) => ({ path: l.path, name: resolveTool(l.path)?.tool.name }))
    .filter((m): m is BlogToolMention => typeof m.name === 'string');
}
