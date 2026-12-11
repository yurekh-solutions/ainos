import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ToastProvider } from "@/lib/toast";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, BRAND_TOKEN } from '@/lib/seo';
import { COMPANY } from '@/lib/site-content';
import { JsonLd } from '@/components/seo/JsonLd';
import { Analytics } from '@/components/analytics/Analytics';
import { LeadContextTracker } from '@/components/marketing/LeadContextTracker';
import { KeepAppAlive } from '@/components/KeepAppAlive';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Kept under ~60 characters so Google shows it untruncated. Leads with the
// one-word brand: this is the fallback title, the og:title and the twitter:title
// for every page that does not set its own, so it is the widest single slot the
// token has.
const DEFAULT_TITLE = "AINOSSUITE — Agentic Business Suite for GST, CRM & HR";

// Webmaster console meta tags. Bing and Naver have no dedicated key in Next's
// Verification type, so their real tag names go through `other`. ChatGPT search
// and Copilot answer from the Bing index, so Bing discovery is AI discovery.
// A key only appears once the matching env var is set — never an empty tag.
const BING_TAG = process.env.BING_SITE_VERIFICATION;
const NAVER_TAG = process.env.NAVER_SITE_VERIFICATION;
const VERIFICATION: NonNullable<Metadata['verification']> = {
  google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  yandex: process.env.YANDEX_SITE_VERIFICATION || undefined,
};
if (BING_TAG || NAVER_TAG) {
  VERIFICATION.other = {
    ...(BING_TAG ? { 'msvalidate.01': BING_TAG } : {}),
    ...(NAVER_TAG ? { 'naver-site-verification': NAVER_TAG } : {}),
  };
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Short suffix: a 24-character brand tail pushed most page titles past the
  // ~60-character SERP cutoff, so pages truncated mid-word.
  title: { default: DEFAULT_TITLE, template: "%s | AINOS" },
  description: SITE_DESCRIPTION,
  // application-name and og:site_name are read on every page, so both carry the
  // one-word brand. SITE_NAME stays as the Organization name in the schema below,
  // because the registered entity is AINOS.
  applicationName: BRAND_TOKEN,
  keywords: [
    "AINOS", "AINOSSUITE", "ainossuite.com", "AINOS Business Suite", "agentic business suite",
    "agentic AI for business", "all-in-one business suite", "business suite India",
    "agentic GST billing", "business software India", "GST billing software", "CRM software",
    "HR and payroll software", "inventory management", "POS software India", "AI marketing tools",
    "Tally integration", "ERP for small business",
  ],
  authors: [{ name: "AINOS" }],
  creator: "AINOS",
  publisher: "AINOS",
  // No canonical / og:url here: children inherit unset fields, and a root canonical
  // would point every page at the home page. Each public page sets its own.
  alternates: {
    types: { "application/rss+xml": "/api/blog-rss" },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: BRAND_TOKEN,
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  // Every webmaster console the site is submitted to. Each tag is optional and
  // only rendered once the matching key is set in the environment, so an unset
  // console cannot emit an empty meta tag.
  verification: VERIFICATION,
  // Declared so a crawler that reads the HTML head can find the plain-text
  // product reference that answer engines are asked to consult.
  other: {
    'llms-txt': '/llms.txt',
    'llms-full': '/llms-full.txt',
  },
  category: 'business software',
  formatDetection: { email: false, address: false, telephone: false },
};

// Site-wide structured data: who publishes the site and what the product is.
// Search engines and AI answer engines resolve "AINOS", "AINOS Business Suite"
// and "ainossuite.com" to this one entity, so a brand mention anywhere in the
// world reinforces the same listing.
const SITE_NAVIGATION = [
  // The home page is the document that should answer the brand query, so it is
  // named with the one-word spelling rather than the display name.
  { name: BRAND_TOKEN, description: 'AINOSSUITE is AINOS — the agentic business suite for GST invoicing, CRM, HR, payroll, inventory, POS and AI agents on one login.', url: '/' },
  // Listed first because it is the URL that answers the bare brand query and the
  // one an answer engine should cite for "what is AINOS".
  { name: 'What is AINOS?', description: 'AINOS is the agentic business suite by Yurekh Solutions Private Limited, Mumbai — the name, the maker and the product in one page.', url: '/ainos' },
  { name: 'AINOS features', description: 'Every suite and tool in the AINOS agentic business suite.', url: '/features' },
  { name: 'AINOS pricing', description: 'Plans, credits and what each AINOS workspace includes.', url: '/pricing' },
  { name: 'Agentic business suite', description: 'What an agentic business suite is and what AINOS covers.', url: '/business-suite' },
  { name: 'Industries', description: 'How each business type runs billing, stock and payroll on AINOS.', url: '/industries' },
  { name: 'Solutions', description: 'AINOS set up by business type, from startup to distribution.', url: '/solutions' },
  { name: 'Compare', description: 'AINOS against Tally, Zoho Books, Vyapar, Busy and ERPNext.', url: '/compare' },
  { name: 'Integrations', description: 'Tally, payments, GST lookup and email connections.', url: '/integrations' },
  { name: 'Security', description: 'Access control, data scoping and how AINOS protects records.', url: '/security' },
  { name: 'FAQ', description: 'Direct answers on GST, pricing, data ownership, trials and support.', url: '/faq' },
  { name: 'Blog', description: 'Guides on GST billing, CRM, payroll and business software choices.', url: '/blog' },
  { name: 'Book a walkthrough', description: 'A working session on one real business workflow in AINOS.', url: '/demo' },
  { name: 'About AINOS', description: 'The company behind AINOS: Yurekh Solutions Private Limited, Mumbai.', url: '/about' },
];

const ORG_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "AINOS",
      alternateName: [
        "AINOS Business Suite",
        "AINOS Suite",
        "AINOSSUITE",
        "AINOS Agentic Business Suite",
        "ainossuite",
        "ainossuite.com",
      ],
      legalName: "AINOS Private Limited",
      // AINOS Private Limited is Agentic Business Suite powered by Yurekh
      // Solutions Private Limited — parentOrganization encodes that
      // "powered by" relationship for search engines and AI answer engines.
      parentOrganization: {
        "@type": "Organization",
        name: "Yurekh Solutions Private Limited",
        legalName: "Yurekh Solutions Private Limited",
        url: "https://yurekh.com/",
      },
      url: SITE_URL,
      foundingDate: "2018",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon.png`,
        caption: "AINOS Business Suite",
      },
      image: `${SITE_URL}/icon.png`,
      description: SITE_DESCRIPTION,
      // The exact brand line the company publishes, so a search for the phrase
      // returns this entity rather than an unrelated company. The second
      // sentence names the collision explicitly: Google's entity panel and AI
      // overviews have been merging this product with Ainos Inc.
      disambiguatingDescription:
        "AINOS Private Limited is Agentic Business Suite powered by Yurekh Solutions Private Limited. It is business software at ainossuite.com, built in Mumbai, India. It is not Ainos Inc. (Nasdaq: AIMD), the US robotics company at ainos.com; the two are unrelated.",
      slogan: "One login. Every business workspace.",
      brand: { "@id": `${SITE_URL}/#brand` },
      // sameAs is what lets Google and AI answers treat these profiles as the
      // same company, so brand mentions off-site reinforce one entity.
      sameAs: [
        "https://www.linkedin.com/company/yurekh-solutions-private-limited/",
        "https://www.instagram.com/yurekhsolutions",
        "https://yurekh.com/",
      ],
      address: {
        "@type": "PostalAddress",
        // The city is stated on /privacy and /terms, so the entity carries the
        // same wording rather than a street address the site never publishes.
        addressLocality: "Mumbai",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
      email: "connect@ainossuite.com",
      // NAP: Google reconciles a business across the web on Name, Address and
      // Phone. The name, city and email were published; the number was nowhere on
      // this domain, so the entity record was missing a leg and Google had no
      // number to attach to the knowledge panel or a sitelink call extension.
      telephone: COMPANY.phone,
      // Built in India, sold everywhere. areaServed tells a search engine that
      // a query from outside India is still in scope for this business.
      foundingLocation: { "@type": "Place", name: "India" },
      areaServed: [
        { "@type": "Country", name: "India" },
        { "@type": "Country", name: "United Arab Emirates" },
        { "@type": "Country", name: "United Kingdom" },
        { "@type": "Country", name: "United States" },
        { "@type": "Country", name: "Australia" },
        { "@type": "Country", name: "Singapore" },
        { "@type": "Place", name: "Worldwide" },
      ],
      knowsAbout: [
        "Agentic business suite",
        "AI agents for business operations",
        "GST invoicing",
        "GSTR-1 and GSTR-3B ready reporting",
        "e-invoicing and e-way bills",
        "Accounting and bookkeeping",
        "Tally data import and export",
        "Customer relationship management",
        "Inventory and warehouse management",
        "Human resources and payroll",
        "Point of sale billing",
        "eCommerce operations",
        "Marketing automation",
        "Artificial intelligence for business",
      ],
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "sales",
          telephone: COMPANY.phone,
          email: "connect@ainossuite.com",
          availableLanguage: ["en", "hi"],
          areaServed: "Worldwide",
        },
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          telephone: COMPANY.phone,
          email: "connect@ainossuite.com",
          availableLanguage: ["en", "hi"],
          areaServed: "Worldwide",
        },
      ],
    },
    {
      "@type": "Brand",
      "@id": `${SITE_URL}/#brand`,
      name: "AINOS",
      alternateName: ["AINOS Business Suite", "AINOS Suite", "AINOSSUITE", "ainossuite"],
      slogan: "One login. Every business workspace.",
      logo: `${SITE_URL}/icon.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ["AINOS", "AINOSSUITE", "ainossuite", "ainossuite.com"],
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: ["en-IN", "en"],
      about: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      // The /demo page and the answer engines both point at this id, so it has to
      // exist; an unresolvable @id silently drops the relationship.
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      alternateName: ["AINOS", "AINOSSUITE"],
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Agentic all-in-one business suite",
      operatingSystem: "Web",
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
      brand: { "@id": `${SITE_URL}/#brand` },
      // The words a buyer types, stated once on the product entity itself.
      featureList: [
        "GST invoicing and quotations",
        "Accounting and day book",
        "CRM and sales pipeline",
        "Inventory and warehouse management",
        "HR and payroll with PF, ESI and professional tax",
        "Point of sale",
        "eCommerce storefront",
        "Projects, tasks and approvals",
        "Helpdesk and knowledge base",
        "Marketing campaigns and AI content",
        "AI studio and business agents",
        "Tally and Excel import and export",
      ],
      sameAs: [
        `${SITE_URL}/features`,
        `${SITE_URL}/pricing`,
        `${SITE_URL}/business-suite`,
      ],
      // Published prices, so the product entity carries an offer instead of
      // making a crawler infer one.
      offers: [
        {
          "@type": "Offer",
          name: "AINOS One — full app set",
          price: "3999",
          priceCurrency: "INR",
          availability: "https://schema.org/InStock",
          url: `${SITE_URL}/pricing`,
        },
      ],
    },
    // The primary destinations, declared as entities. This is what a crawler
    // uses to build the sitelinks under a brand result, and it keeps the
    // product pages attached to the AINOS name instead of to a competitor's.
    ...SITE_NAVIGATION.map((item) => ({
      "@type": "SiteNavigationElement",
      "@id": `${SITE_URL}${item.url}#navigation`,
      name: item.name,
      description: item.description,
      url: `${SITE_URL}${item.url}`,
      isPartOf: { "@id": `${SITE_URL}/#website` },
    })),
  ],
};

// No `dynamic = 'force-dynamic'` here on purpose. It used to sit in this file and
// forced every route - including the ~150 public marketing, feature and industry
// pages - to be rendered on the server on every single request, which is what
// made navigation feel slow behind a single Render instance. Each route group now
// declares what it needs: signed-in shells stay dynamic, public pages are
// prerendered at build time and served as static HTML.

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <JsonLd data={ORG_JSON_LD} />
        {/* First-party measurement. Every tag is skipped unless its id is set,
            so an environment without analytics still ships a clean head. */}
        <Analytics />
        {/* Records the referrer, UTM and landing path for the enquiry form. Reads
            and writes sessionStorage only; no request leaves the browser. */}
        <LeadContextTracker />
        {/* Mounted once at the root so the public marketing pages, the account
            screens and the dashboard all keep the Render instances awake. A
            visitor reading the home page for two minutes is enough to stop the
            next person from hitting a cold start. */}
        <KeepAppAlive />
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
