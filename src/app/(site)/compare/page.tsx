import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Scale, ShieldCheck, Users } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { COMPARISONS } from '@/lib/comparisons';

export const metadata: Metadata = pageMetadata({
  title: 'Compare AINOS — Tally, Zoho, Vyapar, Busy, ERPNext',
  description:
    'Side-by-side comparisons of AINOS with the tools growing businesses already run, including the cases where the other product is the better choice.',
  path: '/compare',
  keywords: ['AINOS comparison', 'business suite vs accounting software', 'Tally alternative', 'ERP comparison India'],
});

const GROUND_RULES = [
  {
    icon: Scale,
    title: 'Both lists are written',
    body: 'Each comparison names the situations where the other tool wins. A page that claims to win every case is not telling you anything you can use.',
  },
  {
    icon: ShieldCheck,
    title: 'Claims about AINOS are checked',
    body: 'Every capability described here is one that exists in the product today and links to the app that owns it.',
  },
  {
    icon: Users,
    title: 'The other product can change',
    body: 'Details about another tool describe the category of product it is. Confirm current features and pricing on their own site before deciding.',
  },
];

export default function ComparePage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': absoluteUrl('/compare'),
          url: absoluteUrl('/compare'),
          name: 'AINOS comparisons',
          description:
            'How AINOS compares with the accounting, billing and ERP tools growing businesses already use.',
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${absoluteUrl('/')}#website` },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: COMPARISONS.map((comparison, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: `AINOS vs ${comparison.name}`,
              url: absoluteUrl(`/compare/${comparison.slug}`),
            })),
          },
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', url: absoluteUrl('/') },
          { name: 'Compare', url: absoluteUrl('/compare') },
        ])}
      />

      <PageHero
        image="/marketing/compare-tablets.png"
        imageAlt="Two tablets side by side on a desk for a direct comparison"
        eyebrow="Compare"
        title="Judge the fit, not the feature list."
        description="Most businesses already run something: an accounting file, a billing app, a sheet, a chat thread. These pages compare AINOS with those tools openly, including where the other one is the better answer."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Compare', href: '/compare' },
        ]}
        actions={[
          { label: 'See pricing', href: '/pricing' },
          { label: 'Browse all features', href: '/features', variant: 'secondary' },
        ]}
        aside={
          <div className="rounded-[1.75rem] border border-purple-100 bg-white p-6 shadow-xl shadow-purple-950/5 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-purple-700">Read these in order</p>
            <ul className="mt-5 divide-y divide-gray-100">
              {COMPARISONS.map((comparison) => (
                <li key={comparison.slug}>
                  <Link
                    href={`/compare/${comparison.slug}`}
                    className="group flex items-center justify-between gap-3 py-3 text-sm font-medium text-gray-800 transition-colors hover:text-[#4c1d95]"
                  >
                    <span className="flex items-center gap-3">
                      <comparison.icon className="h-4 w-4 text-[#5b21b6]" />
                      vs {comparison.name}
                    </span>
                    <ArrowRight className="h-4 w-4 text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#5b21b6]" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-xl ainos-surface px-4 py-3 text-xs leading-relaxed text-purple-100/85">
              If none of these is the tool you run, describe yours and the team will answer the same question directly.
            </div>
          </div>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Choose the tool you run"
          title="Six comparisons, written to be fair."
          description="Each page covers what the other product is built around, where AINOS fits better, where it does not, and what a switch actually involves."
        />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {COMPARISONS.map((comparison) => (
            <Link
              key={comparison.slug}
              href={`/compare/${comparison.slug}`}
              className="group flex flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg hover:shadow-purple-950/5"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100 transition-colors group-hover:bg-[#4c1d95]">
                  <comparison.icon className="h-5 w-5 text-[#5b21b6] transition-colors group-hover:text-white" />
                </span>
                <ArrowRight className="mt-1 h-4 w-4 text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#5b21b6]" />
              </div>
              <h2 className="mt-5 text-lg font-semibold text-gray-950">AINOS vs {comparison.name}</h2>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-gray-400">{comparison.category}</p>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">{comparison.summary}</p>
              <span className="mt-auto pt-5 text-xs font-semibold text-[#5b21b6]">
                Read the comparison
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="How these are written"
            title="Three rules the pages follow."
            description="A comparison is only useful if you can trust the parts that do not flatter the product."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {GROUND_RULES.map((rule) => (
              <div key={rule.title} className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                  <rule.icon className="h-5 w-5 text-[#5b21b6]" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-gray-950">{rule.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{rule.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Compare on your own books"
        title="Run the comparison against your own month of work."
        description="Open a trial, load a few real items and customers, and put one week of actual invoices through it. That answers more than any table."
        actions={[
          { label: 'Start 14-day trial', href: '/auth/register' },
          { label: 'Talk to the team', href: '/contact', variant: 'secondary' },
        ]}
      />
    </>
  );
}
