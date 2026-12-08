import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, ProgrammeNote } from '@/components/marketing/CardKit';
import { FAQS, MODULE_ROWS } from '@/lib/card-content';

const PATH = '/card/integrations';
const FAQS_HERE = FAQS.integrations;

const WEEK = [
  { time: 'Monday, 07:40', title: 'A driver fuels up', body: 'The fuel card clears ₹1,800 at a highway pump. Online payments stay off on that card, so nothing else can be bought with it.' },
  { time: 'Tuesday, 20:10', title: 'A sales card pays for a client dinner', body: 'Within the dining category and the nightly ceiling. The bill is photographed at the table, before the team leaves.' },
  { time: 'Thursday, 11:00', title: 'A subscription renews', body: 'The single-vendor virtual card carries the fixed ceiling, so the renewal clears at the approved amount instead of the vendor’s new list price.' },
  { time: 'Friday, 16:30', title: 'A branch tops up', body: 'The branch manager card is reloaded for the week, replacing the petty cash box. Head office sees the balance the same afternoon.' },
];

export const metadata: Metadata = pageMetadata({
  title: 'Company Card Inside the AINOS Suite',
  description:
    'Travel, fleet, subscriptions, payroll rewards and bills settle through one company wallet, so the card, the record and the books stay on one login.',
  path: PATH,
  keywords: ['business suite corporate card', 'travel and fleet card', 'subscription virtual card', 'one wallet business spend'],
});

export default function CardIntegrationsPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'The AINOS corporate card inside the business suite',
          inLanguage: 'en-IN',
          about: { '@id': `${absoluteUrl('/card')}#product` },
          isPartOf: { '@id': `${absoluteUrl('/')}#website` },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          '@id': `${absoluteUrl(PATH)}#faq`,
          mainEntity: FAQS_HERE.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', url: absoluteUrl('/') },
          { name: 'Corporate card', url: absoluteUrl('/card') },
          { name: 'Inside the suite', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        image="/marketing/integration-dock.png"
        imageAlt="A tidy desk with a laptop and a docked phone, the setup where one workspace replaces separate tools"
        eyebrow="Inside the suite"
        title="The card settles what the other modules decide."
        description="Travel knows the trip budget. Fleet knows the fuel log. People knows who joined. The card is where those decisions become payments, and the expense record is created at the same moment."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Inside the suite', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the whole suite', href: '/business-suite', variant: 'secondary' },
        ]}
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Module by module"
          title="Six workflows, one funding source."
          description="Each row is a module that already produces spend, and the card behaviour that belongs with it."
        />
        <div className="mt-8 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <div className="hidden grid-cols-[minmax(0,0.75fr)_minmax(0,1.1fr)_minmax(0,1.25fr)] gap-6 bg-[#fbfaff] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-purple-700 md:grid">
            <span>Module</span>
            <span>What the team does</span>
            <span>How the card answers</span>
          </div>
          <div className="divide-y divide-purple-50">
            {MODULE_ROWS.map((row) => (
              <div
                key={row.module}
                className="grid gap-2 px-5 py-4 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.1fr)_minmax(0,1.25fr)] md:items-baseline md:gap-6 md:px-6"
              >
                <p className="text-sm font-semibold text-gray-950">{row.module}</p>
                <p className="text-sm leading-relaxed text-gray-600">
                  <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400 md:hidden">
                    Workflow
                  </span>
                  {row.workflow}
                </p>
                <p className="text-sm leading-relaxed text-purple-900">
                  <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-purple-400 md:hidden">
                    Card
                  </span>
                  {row.card}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <Link href="/features/finance" className="inline-flex items-center gap-1.5 font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
            AINOS Finance <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/features/operations" className="inline-flex items-center gap-1.5 font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
            Fleet and field operations <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/features/people" className="inline-flex items-center gap-1.5 font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
            People and payroll <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="A working week"
            title="What it looks like when the card and the records agree."
            description="Four ordinary payments, each one already attached to the module that authorised it."
          />
          <ol className="mt-8 grid gap-4 sm:grid-cols-2">
            {WEEK.map((item) => (
              <li key={item.time} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-purple-500">{item.time}</p>
                <h3 className="mt-2 text-sm font-semibold text-gray-950">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {[
            {
              title: 'One verification, many cards',
              body: 'The company completes KYB once. Every card issued after that inherits the same verified entity, which is what makes a thirty-day rollout possible.',
            },
            {
              title: 'One wallet, many budgets',
              body: 'Department ceilings, trip budgets and vendor limits all draw from the same funded balance, so treasury sees one number instead of six float balances.',
            },
            {
              title: 'One ledger, many modules',
              body: 'The transaction lands against the expense head used by Finance, so a card payment and an invoice are read in the same report.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-3xl ainos-surface p-6 text-white">
              <h3 className="text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-purple-100/85">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="The suite and the card." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="See the whole picture"
        title="Walk the module that creates the spend."
        description="A guided session can start in fleet, travel or finance — wherever the money currently leaves the business — and then show where the card would sit."
        actions={[
          { label: 'Book a walkthrough', href: '/demo' },
          { label: 'Compare the card options', href: '/card/compare', variant: 'secondary' },
        ]}
      />
    </>
  );
}
