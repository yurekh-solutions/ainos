/**
 * Public navigation and company facts shared by the marketing header, footer,
 * sitemap and structured data. Keeping one list means a new page cannot ship as
 * an orphan that crawlers and visitors cannot reach.
 */

export type NavLink = { label: string; href: string; note?: string };
export type NavColumn = { title: string; links: readonly NavLink[] };
export type NavEntry =
  | { kind: 'menu'; label: string; columns: readonly NavColumn[] }
  | { kind: 'link'; label: string; href: string };

/**
 * The header menu. Every public page in FOOTER_GROUPS appears here too, grouped
 * the same way, so no page is reachable from the footer only.
 */
export const SITE_NAV: readonly NavEntry[] = [
  {
    kind: 'menu',
    label: 'Product',
    columns: [
      {
        title: 'The suite',
        links: [
          { label: 'Agentic business suite', href: '/business-suite', note: 'AI agents on every module, one login' },
          { label: 'All features', href: '/features', note: 'The full tool list' },
          { label: 'Corporate card', href: '/card', note: 'Prepaid team cards on one wallet' },
          { label: 'Solutions', href: '/solutions' },
          { label: 'Industries', href: '/industries' },
          { label: 'Compare', href: '/compare' },
          { label: 'Coverage', href: '/coverage' },
        ],
      },
      {
        title: 'Platform',
        links: [
          { label: 'Integrations', href: '/integrations' },
          { label: 'Security', href: '/security' },
          { label: 'Pricing', href: '/pricing' },
        ],
      },
    ],
  },
  {
    kind: 'menu',
    label: 'Resources',
    columns: [
      {
        title: 'Learn',
        links: [
          { label: 'Blog', href: '/blog' },
          { label: 'Glossary', href: '/glossary' },
          { label: 'FAQ', href: '/faq' },
        ],
      },
      {
        title: 'Get started',
        links: [
          { label: 'Book a walkthrough', href: '/demo' },
          { label: 'Site map', href: '/site-map' },
        ],
      },
      {
        title: 'Legal',
        links: [
          { label: 'Privacy', href: '/privacy' },
          { label: 'Terms', href: '/terms' },
          // Payment gateways reviewing the merchant account look for these two pages
          // specifically, and require them reachable from the footer of every page.
          { label: 'Refund Policy', href: '/refund-policy' },
          { label: 'Cancellation Policy', href: '/cancellation-policy' },
        ],
      },
    ],
  },
  {
    kind: 'menu',
    label: 'Company',
    columns: [
      {
        title: 'AINOS',
        links: [
          { label: 'What is AINOS?', href: '/ainos', note: 'The name, the maker, the product' },
          { label: 'About', href: '/about' },
          { label: 'Careers', href: '/careers' },
          { label: 'Partners', href: '/partners' },
        ],
      },
      {
        title: 'Talk to us',
        links: [
          { label: 'Contact', href: '/contact' },
          { label: 'Yurekh', href: 'https://yurekh.com/' },
        ],
      },
    ],
  },
  { kind: 'link', label: 'Pricing', href: '/pricing' },
];

export const FOOTER_GROUPS = [
  {
    title: 'Product',
    links: [
      { label: 'Business suite', href: '/business-suite' },
      { label: 'All features', href: '/features' },
      { label: 'Corporate card', href: '/card' },
      { label: 'Solutions', href: '/solutions' },
      { label: 'Industries', href: '/industries' },
      { label: 'Compare', href: '/compare' },
      { label: 'Coverage', href: '/coverage' },
      { label: 'Integrations', href: '/integrations' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Security', href: '/security' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'What is AINOS?', href: '/ainos' },
      { label: 'About', href: '/about' },
      { label: 'Careers', href: '/careers' },
      { label: 'Partners', href: '/partners' },
      { label: 'Contact', href: '/contact' },
      { label: 'Blog', href: '/blog' },
      { label: 'Yurekh', href: 'https://yurekh.com/' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'FAQ', href: '/faq' },
      { label: 'Glossary', href: '/glossary' },
      { label: 'Book a walkthrough', href: '/demo' },
      { label: 'Site map', href: '/site-map' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      // Four legal links, not two: a gateway assessing the merchant account rejects a
      // site that has no refund or cancellation page linked site-wide.
      { label: 'Refund Policy', href: '/refund-policy' },
      { label: 'Cancellation Policy', href: '/cancellation-policy' },
    ],
  },
] as const;

/** Static public pages that belong in the XML sitemap. */
export const MARKETING_ROUTES = [
  // The brand page leads: it is the URL that answers the bare query "ainos".
  { path: '/ainos', priority: 0.95, changeFrequency: 'weekly' as const },
  { path: '/business-suite', priority: 0.95, changeFrequency: 'weekly' as const },
  { path: '/card', priority: 0.9, changeFrequency: 'weekly' as const },
  { path: '/card/corporate-expense-card', priority: 0.85, changeFrequency: 'monthly' as const },
  { path: '/card/spend-controls', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/card/limits-and-fees', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/card/gift-cards', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/card/integrations', priority: 0.75, changeFrequency: 'monthly' as const },
  { path: '/card/security', priority: 0.75, changeFrequency: 'monthly' as const },
  { path: '/card/compare', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/card/onboarding', priority: 0.75, changeFrequency: 'monthly' as const },
  { path: '/about', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/solutions', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/industries', priority: 0.9, changeFrequency: 'monthly' as const },
  { path: '/compare', priority: 0.85, changeFrequency: 'monthly' as const },
  { path: '/coverage', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/integrations', priority: 0.7, changeFrequency: 'monthly' as const },
  { path: '/pricing', priority: 0.9, changeFrequency: 'weekly' as const },
  { path: '/demo', priority: 0.7, changeFrequency: 'monthly' as const },
  { path: '/faq', priority: 0.8, changeFrequency: 'monthly' as const },
  { path: '/careers', priority: 0.5, changeFrequency: 'monthly' as const },
  { path: '/partners', priority: 0.6, changeFrequency: 'monthly' as const },
  { path: '/security', priority: 0.6, changeFrequency: 'yearly' as const },
  { path: '/contact', priority: 0.6, changeFrequency: 'yearly' as const },
  { path: '/glossary', priority: 0.7, changeFrequency: 'monthly' as const },
  { path: '/site-map', priority: 0.4, changeFrequency: 'monthly' as const },
];

/**
 * The one place the business phone lives.
 *
 * Google matches a company across the web on Name, Address and Phone. The name,
 * city and email were already published in the Organization schema; the number
 * appeared nowhere on this domain, so the record was incomplete and no call
 * button could exist. Every tel: link, WhatsApp deep link and ContactPoint below
 * is derived from these digits, so the three can never disagree with each other
 * or with the number already published on yurekh.com.
 *
 * This is the number AINOS already uses for payment confirmations in lib/billing.ts
 * and the one Yurekh Solutions publishes site-wide, so it is not a new contact
 * route being invented here.
 */
const PHONE_DIGITS = '919136242706';

export const COMPANY = {
  name: 'AINOS Business Suite',
  legalName: 'Yurekh Solutions Private Limited',
  location: 'Mumbai · Serving clients worldwide',
  email: 'connect@ainossuite.com',
  website: 'https://ainossuite.com',
  tagline: 'One login. Every business workspace.',
  // Display form carries the grouping Indian readers expect; the href is the
  // bare digits so a dialler never receives a space.
  phone: '+91 91362 42706',
  phoneHref: `tel:+${PHONE_DIGITS}`,
  whatsappHref: `https://wa.me/${PHONE_DIGITS}`,
  hours: 'Mon–Sat, 10:00–19:00 IST',
} as const;
