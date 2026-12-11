import type { Metadata } from 'next';

/**
 * Canonical origin for every absolute URL the site publishes (sitemap, canonical, OG).
 * Always the production domain — never the per-environment app URL — so the
 * Render subdomain and localhost both point search engines at ainossuite.com.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ainossuite.com').replace(/\/+$/, '');

export const SITE_NAME = 'AINOS Business Suite';

/** Short brand string used inside page titles and social cards. */
export const SITE_SHORT_NAME = 'AINOS';

export const SITE_DESCRIPTION =
  'AINOS Business Suite is an agentic business suite: GST invoicing, accounting, CRM, HR, inventory, POS, marketing and AI agents in one workspace.';

/**
 * Terms every public page competes for. AINOS is an Indian brand selling
 * globally, so each page repeats the category phrase ("business suite") next to
 * the brand name — that pairing is what teaches search engines and AI answer
 * engines which company answers the query.
 */
export const BRAND_KEYWORDS = [
  'AINOS',
  'AINOS Business Suite',
  'ainossuite',
  'agentic business suite',
  'agentic AI for business',
  'business suite',
  'all-in-one business suite',
  // Kept for discovery: buyers still type the old category words into search,
  // even though every page now describes the product as agentic.
  'business management software India',
];

/** Page keywords first, then the shared brand set, without duplicates. */
export function withBrandKeywords(keywords: string[] = []): string[] {
  return Array.from(new Set([...keywords, ...BRAND_KEYWORDS]));
}

export const absoluteUrl = (path = '/'): string =>
  `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

// Root app/opengraph-image.tsx. Next drops it once a page sets its own openGraph,
// so per-page cards reference it explicitly.
const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: SITE_NAME };

/**
 * Builds a meta description in Google's ~155-character snippet window: starts from
 * `base` and appends `extras` (joined as a list) only while they still fit.
 */
export function metaDescription(base: string, extras: string[] = [], max = 155): string {
  let out = base.trim();
  const picked: string[] = [];
  for (const extra of extras) {
    const next = `${out} Includes ${[...picked, extra].join(', ')}.`;
    if (next.length > max) break;
    picked.push(extra);
  }
  if (picked.length) out = `${out} Includes ${picked.join(', ')}.`;
  return out.length > max ? `${out.slice(0, out.lastIndexOf(' ', max - 1))}…` : out;
}

/**
 * Cuts at a word boundary so a trimmed string never ends mid-word.
 * Google truncates a title around 60 characters and rewrites a description it
 * considers too long, so an over-length string is a lost slot, not a soft fail.
 */
function clampAtWord(text: string, max: number, ellipsis = true): string {
  const value = text.replace(/\s+/g, ' ').trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  const head = (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[,;:—–-]+$/, '');
  return ellipsis ? `${head}…` : head;
}

/**
 * No ellipsis on a title: the browser tab, the Open Graph card and the JSON-LD
 * `name` all read it, and a title that ends in "…" looks broken outside a SERP.
 * Google draws its own truncation mark.
 */
export const clampTitle = (text: string, max = 60): string => clampAtWord(text, max, false);
export const clampDescription = (text: string, max = 155): string => clampAtWord(text, max);

// The root layout appends "| AINOS" to every page title. Pages that already
// name the brand in their own title would render it twice ("About AINOS |
// AINOS"), so those keep their title verbatim and skip the template.
const BRAND_IN_TITLE = /\bAINOS\b/i;

/**
 * Per-page metadata with a self-referencing canonical and matching Open Graph /
 * Twitter cards. `title` is the page-specific part; the root layout's template
 * appends the brand unless the title already carries it.
 */
export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noindex?: boolean;
}): Metadata {
  // Both strings are clamped here rather than at each call site: a page whose
  // description runs long gets its snippet rewritten by Google from whatever
  // text sits early in the body, which is how a compliance footnote ended up
  // as the home page's search description.
  const title = clampTitle(opts.title);
  const description = clampDescription(opts.description);
  const { path, keywords, noindex } = opts;
  return {
    title: BRAND_IN_TITLE.test(title) ? { absolute: title } : title,
    description,
    keywords: withBrandKeywords(keywords),
    // One canonical URL, plus hreflang entries so the single English edition
    // serves India and every other market instead of competing with itself.
    alternates: {
      canonical: path,
      languages: { 'en-IN': path, en: path, 'x-default': path },
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_IN',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description, images: [DEFAULT_OG_IMAGE.url] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
