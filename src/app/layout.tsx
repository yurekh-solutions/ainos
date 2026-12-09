import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ToastProvider } from "@/lib/toast";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { KeepAppAlive } from "@/components/KeepAppAlive";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Kept under ~60 characters so Google shows it untruncated.
const DEFAULT_TITLE = "AINOS — Agentic Business Suite for GST, CRM & HR";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Short suffix: a 24-character brand tail pushed most page titles past the
  // ~60-character SERP cutoff, so pages truncated mid-word.
  title: { default: DEFAULT_TITLE, template: "%s | AINOS" },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "AINOS", "AINOS Business Suite", "agentic business suite", "agentic AI for business",
    "all-in-one business suite", "business suite India", "agentic GST billing",
    "business software India", "GST billing software", "CRM software", "HR and payroll software",
    "inventory management", "POS software India", "AI marketing tools", "Tally integration",
    "ERP for small business",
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
    siteName: SITE_NAME,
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
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

// Site-wide structured data: who publishes the site and what the product is.
// Search engines and AI answer engines resolve "AINOS", "AINOS Business Suite"
// and "ainossuite.com" to this one entity, so a brand mention anywhere in the
// world reinforces the same listing.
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
      numberOfEmployees: { "@type": "QuantitativeValue", minValue: 51, maxValue: 200 },
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon.png`,
        caption: "AINOS Business Suite",
      },
      image: `${SITE_URL}/icon.png`,
      description: SITE_DESCRIPTION,
      // The exact brand line the company publishes, so a search for the phrase
      // returns this entity rather than an unrelated company.
      disambiguatingDescription:
        "AINOS Private Limited is Agentic Business Suite powered by Yurekh Solutions Private Limited.",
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
        addressCountry: "IN",
      },
      // Built in India, sold everywhere. areaServed tells a search engine that
      // a query from outside India is still in scope for this business.
      foundingLocation: { "@type": "Place", name: "India" },
      areaServed: [
        { "@type": "Country", name: "India" },
        { "@type": "Place", name: "Worldwide" },
      ],
      knowsAbout: [
        "Agentic business suite",
        "AI agents for business operations",
        "GST invoicing",
        "Accounting and bookkeeping",
        "Customer relationship management",
        "Inventory and warehouse management",
        "Human resources and payroll",
        "Point of sale billing",
        "eCommerce operations",
        "Marketing automation",
        "Artificial intelligence for business",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "connect@ainossuite.com",
        availableLanguage: ["en", "hi"],
        areaServed: "Worldwide",
      },
    },
    {
      "@type": "Brand",
      "@id": `${SITE_URL}/#brand`,
      name: "AINOS",
      alternateName: ["AINOS Business Suite", "AINOS Suite", "ainossuite"],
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
      name: SITE_NAME,
      alternateName: "AINOS",
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Agentic all-in-one business suite",
      operatingSystem: "Web",
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
      brand: { "@id": `${SITE_URL}/#brand` },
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
