import type { Metadata } from 'next';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { HOME_FAQS } from '@/lib/faqs';
import { SEO_SUITES } from '@/lib/seo-catalog';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import LandingPage from '@/components/landing/LandingPage';

// Server entry for the home page so it carries its own canonical and social card;
// the interactive landing UI itself is a client component.
//
// The title and the description both lead with AINOSSUITE because that is the
// token people type: the site lives at ainossuite.com, so a search for the
// one-word brand has to find it opening a sentence, not only sitting inside a
// URL. Google has almost no corpus for the word and reads it as a misspelling
// ("did you mean: sonosuite") unless pages state it as a name.
//
// Both strings sit inside Google's SERP window (59 and 150 characters). The
// description matters more than it looks: when it runs long, Google stops using
// it and lifts a sentence out of the page body instead.
const HOME_TITLE = 'AINOSSUITE — AINOS Agentic Business Suite for GST, CRM & HR';
const HOME_DESCRIPTION =
  'AINOSSUITE is AINOS, the agentic business suite at ainossuite.com: GST invoicing, accounting, CRM, inventory, HR, payroll, POS and AI agents on one login.';

export const metadata: Metadata = {
  ...pageMetadata({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    path: '/',
    keywords: [
      'agentic business suite',
      'business automation company India',
      'agentic automation platform',
      'agentic AI for business',
      'all-in-one business suite',
      'business software India',
      'GST billing software',
      'CRM software',
      'HR and payroll software',
      'ERP for small business',
    ],
  }),
  // The page title already carries the brand.
  title: { absolute: HOME_TITLE },
};

// FAQPage is the signal answer engines read to quote the home page directly.
const FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': `${absoluteUrl('/')}#faq`,
  mainEntity: HOME_FAQS.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
};

// The automation block is marked speakable so voice assistants and answer
// engines quote the positioning instead of guessing from the navigation.
const WEBPAGE_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': `${absoluteUrl('/')}#webpage`,
  url: absoluteUrl('/'),
  name: HOME_TITLE,
  description: HOME_DESCRIPTION,
  about: { '@id': `${absoluteUrl('/')}#organization` },
  isPartOf: { '@id': `${absoluteUrl('/')}#organization` },
  speakable: {
    '@type': 'SpeakableSpecification',
    cssSelector: ['#automation h2', '#automation p'],
  },
  mainEntity: { '@id': `${absoluteUrl('/')}#faq` },
};

// One crawlable list of every suite, generated from the same catalog the
// /features pages read, so the home page never drifts from the product.
const SUITE_LIST_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  '@id': `${absoluteUrl('/')}#suites`,
  name: 'AINOS suites',
  numberOfItems: SEO_SUITES.length,
  itemListElement: SEO_SUITES.map((suite, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: suite.name,
    description: suite.headline,
    url: absoluteUrl(`/features/${suite.slug}`),
  })),
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={FAQ_JSON_LD} />
      <JsonLd data={WEBPAGE_JSON_LD} />
      <JsonLd data={SUITE_LIST_JSON_LD} />
      <JsonLd
        data={breadcrumbJsonLd([{ name: 'Home', url: absoluteUrl('/') }])}
      />
      <LandingPage />
    </>
  );
}
