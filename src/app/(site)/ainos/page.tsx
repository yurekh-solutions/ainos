import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BadgeCheck, Boxes, CircleAlert } from 'lucide-react';
import { pageMetadata, absoluteUrl, SITE_URL } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { SEO_SUITES } from '@/lib/seo-catalog';
import { BRAND_FAQS, NOT_AINOS_INC_FACTS } from '@/lib/faqs';
import { COMPANY } from '@/lib/site-content';

/**
 * The brand page. The word "ainos" is shared with a US-listed robotics company,
 * so the only way this site can answer that query is with one page whose URL,
 * title, headings and body all state the brand plainly: what AINOS is, who makes
 * it, what it does, and which AINOS it is not.
 *
 * Both spellings are carried here on purpose. "ainossuite" is what people type
 * because it is the domain, and an answer engine that finds the one-word form
 * only inside URLs has nothing to quote, so it falls back to the nearest known
 * entity. The string has to open sentences in the body copy.
 */
export const metadata: Metadata = pageMetadata({
  title: 'AINOS — Agentic Business Suite by Yurekh Solutions',
  description:
    'AINOS, written AINOSSUITE, is the agentic business suite by Yurekh Solutions in Mumbai: GST invoicing, CRM, inventory, HR, payroll, POS and AI agents.',
  path: '/ainos',
  keywords: [
    'what is AINOS',
    'AINOS by Yurekh Solutions',
    'AINOS business suite',
    'ainossuite',
    'AINOS login',
    'AINOS features',
    'AINOS vs Ainos Inc',
  ],
});

const IDENTITY = [
  { label: 'Product', value: 'AINOS — an agentic business suite for GST billing, accounting, CRM, inventory, HR, payroll, POS and AI agents.' },
  { label: 'Brand form', value: 'AINOS; written as one word as AINOSSUITE.' },
  { label: 'Made by', value: 'Yurekh Solutions Private Limited, Mumbai, India.' },
  { label: 'Domain', value: 'ainossuite.com' },
  { label: 'Since', value: 'Yurekh Solutions has been delivering software since 2018.' },
  { label: 'Enquiries', value: COMPANY.email },
];

const MEANINGS = [
  {
    icon: BadgeCheck,
    title: 'AINOS — this product',
    body: 'The agentic business suite sold and supported from ainossuite.com. Built and operated by Yurekh Solutions Private Limited in Mumbai. When a customer, invoice or review here says AINOS, this is what it means.',
    href: '/business-suite',
    linkLabel: 'Open the suite overview',
  },
  {
    icon: Boxes,
    title: 'AINOSSUITE — the same brand, one word',
    body: 'AINOSSUITE is the single-word form of the brand and the domain it is sold on: ainossuite.com. Both spellings describe the same product, the same login and the same company.',
    href: '/features',
    linkLabel: 'See every app and tool',
  },
  {
    icon: CircleAlert,
    title: 'Ainos Inc. — a different company',
    body: 'Ainos Inc. (Nasdaq: AIMD, formerly Amarillo Biosciences) is a US-listed company building autonomous robots and drones for infrastructure inspection. It works from ainos.com and has no relationship with this business suite.',
    href: '/about',
    linkLabel: 'Read the full distinction',
  },
];

const TOOL_COUNT = SEO_SUITES.reduce((total, suite) => total + suite.tools.length, 0);

export default function AinosBrandPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          '@id': absoluteUrl('/ainos'),
          name: 'AINOS — agentic business suite by Yurekh Solutions',
          description:
            'A single page defining what AINOS is, who builds it, which apps it contains and how it differs from the unrelated US company Ainos Inc.',
          url: absoluteUrl('/ainos'),
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${SITE_URL}/#website` },
          about: [{ '@id': `${SITE_URL}/#organization` }, { '@id': `${SITE_URL}/#software` }, { '@id': `${SITE_URL}/#brand` }],
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', url: absoluteUrl('/') },
          { name: 'AINOS', url: absoluteUrl('/ainos') },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: BRAND_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />

      <PageHero
        eyebrow="The AINOS Name"
        title="AINOS is the agentic business suite built by Yurekh Solutions."
        description="AINOS and AINOSSUITE are the same product. What the name means, who stands behind it, what runs inside it — and the unrelated company that shares the spelling."
        breadcrumbs={[{ name: 'Home', href: '/' }, { name: 'AINOS', href: '/ainos' }]}
        actions={[
          { label: 'Explore the suite', href: '/business-suite' },
          { label: 'Book a walkthrough', href: '/demo', variant: 'secondary' },
        ]}
        aside={
          <div className="rounded-[1.75rem] border border-purple-100 bg-white p-6 shadow-xl shadow-purple-950/5 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-purple-700">Identity card</p>
            <dl className="mt-4 space-y-3.5">
              {IDENTITY.map((row) => (
                <div key={row.label}>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">{row.label}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-gray-700">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Definition"
              title="What is AINOS?"
              description="The short answer, in the words the product uses on screen."
            />
          </div>
          <div className="space-y-5 text-base leading-relaxed text-gray-600 lg:col-span-7">
            <p>
              AINOS is an <strong className="font-semibold text-gray-950">agentic business suite</strong> from Yurekh
              Solutions Private Limited, sold from ainossuite.com. It runs GST invoicing and accounting, CRM, inventory,
              HR and payroll, projects, point of sale, marketing and AI tools as one workspace on a single login, so a
              business keeps one record per customer, product and rupee instead of copying the same fact between apps.
            </p>
            <p>
              Agentic means the suite prepares the next step rather than waiting for every click: it drafts documents
              from records that already exist, chases what is overdue, assembles GST-ready summaries and suggests the
              follow-up due on a deal. A person approves anything that leaves the business.
            </p>
            <p>
              It is built for small and mid-sized businesses — service companies, agencies, retailers, distributors,
              manufacturers, pharmacies, clinics and startups — that have outgrown spreadsheets and a collection of
              unrelated tools, and that want the compliance work to sit inside daily operations instead of beside it.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Three things the name can mean"
            title="One spelling, two companies and one product name written two ways."
            description="Search results and AI assistants merge these. The distinction is stated here, in full sentences, so it can be read by a crawler and by a person."
          />
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {MEANINGS.map((item) => (
              <div
                key={item.title}
                className="flex flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg hover:shadow-purple-950/5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                  <item.icon className="h-5 w-5 text-[#5b21b6]" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-950">{item.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{item.body}</p>
                <Link
                  href={item.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] transition-colors hover:text-[#4c1d95]"
                >
                  {item.linkLabel} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-8 overflow-x-auto rounded-3xl border border-purple-100 bg-white">
            <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
              <caption className="px-6 pt-6 text-left text-sm font-semibold text-gray-950">
                AINOS business suite beside Ainos Inc., side by side
              </caption>
              <thead>
                <tr className="border-b border-purple-100 text-[11px] uppercase tracking-[0.14em] text-gray-500">
                  <th scope="col" className="px-6 py-3 font-semibold">Fact</th>
                  <th scope="col" className="px-6 py-3 font-semibold">AINOS (ainossuite.com)</th>
                  <th scope="col" className="px-6 py-3 font-semibold">Ainos Inc. (ainos.com)</th>
                </tr>
              </thead>
              <tbody>
                {NOT_AINOS_INC_FACTS.map((row) => (
                  <tr key={row.label} className="border-b border-gray-100 align-top last:border-b-0">
                    <th scope="row" className="px-6 py-4 font-semibold text-gray-950">{row.label}</th>
                    <td className="px-6 py-4 leading-relaxed text-gray-600">{row.ainos}</td>
                    <td className="px-6 py-4 leading-relaxed text-gray-600">{row.other}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="What is inside"
          title={`${SEO_SUITES.length} connected suites, ${TOOL_COUNT} tools, one login.`}
          description="AINOS is modular without being fragmented: start with one workspace, add the next when the team needs it, and the records stay shared."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SEO_SUITES.map((suite) => (
            <Link
              key={suite.slug}
              href={`/features/${suite.slug}`}
              className="group flex flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg hover:shadow-purple-950/5"
            >
              <h3 className="text-base font-semibold text-gray-950">{suite.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{suite.headline}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b21b6]">
                {suite.tools.length} tools <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-gray-100 bg-white py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div>
            <SectionHeading
              eyebrow="Who it is for"
              title="Built around the businesses that actually use it."
              description="Fourteen industry setups describe the same suite with different defaults — stock-first for a distributor, project-first for an agency, payroll-first for a growing team."
            />
            <div className="mt-6 flex flex-wrap gap-2.5">
              {[
                { label: 'Retail & ecommerce', href: '/industries/retail-and-ecommerce' },
                { label: 'Wholesale & distribution', href: '/industries/wholesale-distribution' },
                { label: 'Manufacturing', href: '/industries/manufacturing' },
                { label: 'Agencies', href: '/industries/agencies-and-professional-services' },
                { label: 'Logistics', href: '/industries/logistics-and-field-operations' },
                { label: 'Pharmacies', href: '/industries/pharmacies-and-medical-stores' },
                { label: 'Startups', href: '/industries/startups-and-new-businesses' },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full border border-purple-100 bg-[#fbfaff] px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:border-purple-300 hover:text-[#4c1d95]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <Link
              href="/industries"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] transition-colors hover:text-[#4c1d95]"
            >
              All industry setups <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div>
            <SectionHeading
              eyebrow="How people start"
              title="Register the company, choose the apps, invite the team."
              description="AINOS One carries the full app set in one subscription; individual workspaces can also be bought per seat. Both are priced in your local currency on the pricing page."
            />
            <ul className="mt-6 space-y-3">
              {[
                { label: 'Plans, per-seat pricing and credits', href: '/pricing' },
                { label: 'Create a company account', href: '/auth/register' },
                { label: 'Sign in to an existing workspace', href: '/auth/signin' },
                { label: 'How AINOS handles data and access', href: '/security' },
                { label: 'Compare AINOS with an existing tool', href: '/compare' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-center justify-between rounded-2xl border border-gray-100 bg-white px-5 py-3.5 text-sm font-medium text-gray-800 shadow-sm transition-colors hover:border-purple-200 hover:text-[#4c1d95]"
                  >
                    {item.label}
                    <ArrowRight className="h-4 w-4 text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#5b21b6]" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Asked most about the name"
          title="Questions people type before they decide."
        />
        <dl className="mt-8 grid gap-4 lg:grid-cols-2">
          {BRAND_FAQS.map((item) => (
            <div key={item.question} className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
              <dt className="text-base font-semibold text-gray-950">{item.question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-gray-600">{item.answer}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-gray-500">
          More on{' '}
          <Link href="/faq" className="font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
            the full AINOS FAQ
          </Link>{' '}, or read{' '}
          <Link href="/business-suite" className="font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
            what an agentic business suite changes
          </Link>{' '}
          for a team moving off disconnected tools.
        </p>
      </section>

      <CtaBand
        eyebrow="Talk to the people who build it"
        title="Ask anything about AINOS before you start."
        description="Send the team a question about modules, migration from Tally or Excel, GST workflows or pricing, and a person replies."
        actions={[
          { label: 'Send an enquiry', href: '/contact#enquiry' },
          { label: 'Start with a trial account', href: '/auth/register', variant: 'secondary' },
        ]}
      />
    </>
  );
}
