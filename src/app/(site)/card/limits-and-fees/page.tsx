import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Banknote, Coins, Landmark, ReceiptText } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, ProgrammeNote, SpecRows } from '@/components/marketing/CardKit';
import { FAQS, FEE_EXAMPLES, FEE_ROWS, ISSUER_FEE_ROWS } from '@/lib/card-content';

const PATH = '/card/limits-and-fees';
const FAQS_HERE = FAQS.fees;

const ISSUER_POINTS = [
  {
    icon: Coins,
    title: 'Published before onboarding',
    body: 'The issuer’s schedule of charges is handed to a company before verification starts, so the cost of a card is known before anyone is issued one.',
  },
  {
    icon: ReceiptText,
    title: 'Debited, never invoiced',
    body: 'Charges that apply to a card are debited from the card balance as they occur, so they appear in the same transaction ledger as the spend.',
  },
  {
    icon: Landmark,
    title: 'Reconciled with the wallet',
    body: 'Every charge lands in the company workspace next to the transaction that caused it, which is what the accountant needs at month end.',
  },
];

export const metadata: Metadata = pageMetadata({
  title: 'AINOS Card Limits and Fees — Prepaid Rules',
  description:
    'The planned limits on an AINOS corporate card: the ₹2,00,000 balance cap, ATM ceilings, cash charges and the fees the issuer still sets.',
  path: PATH,
  keywords: [
    'prepaid card limits India',
    'PPI balance limit 2 lakh',
    'corporate card ATM charges',
    'AINOS card fees',
  ],
});

export default function CardLimitsPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS corporate card limits and fees',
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
          { name: 'Limits and fees', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Limits and fees"
        title="Every ceiling and every charge, before anyone taps a card."
        description="A prepaid card has fixed limits set by regulation and open charges set by the issuer. This page separates the two, so a finance team can plan the cost of a programme instead of discovering it on the first statement."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Limits and fees', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Read the expense card rules', href: '/card/corporate-expense-card', variant: 'secondary' },
        ]}
        aside={
          <div className="space-y-4">
            <div className="ainos-surface-dots rounded-3xl p-6 text-white shadow-[0_24px_60px_-30px_rgba(76,29,149,0.55)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-200">ATM ceiling</p>
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-3xl font-semibold tracking-tight">₹2,000</p>
                  <p className="mt-1 text-xs leading-relaxed text-purple-100/80">per withdrawal, on cards where cash is enabled</p>
                </div>
                <div className="h-px bg-white/15" />
                <div>
                  <p className="text-3xl font-semibold tracking-tight">₹10,000</p>
                  <p className="mt-1 text-xs leading-relaxed text-purple-100/80">per card, per month, across all withdrawals</p>
                </div>
              </div>
              <p className="mt-5 border-t border-white/15 pt-4 text-[11px] leading-relaxed text-purple-100/70">
                ₹25 plus GST per withdrawal · ₹10 plus GST per balance enquiry or PIN change
              </p>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-white p-4 text-xs leading-relaxed text-gray-600">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">Balance ceiling</p>
              <p className="mt-2">
                ₹2,00,000 per card is the statutory ceiling for a Full-KYC prepaid instrument. It is a cap, not a target —
                most roles are set far below it.
              </p>
            </div>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Fixed by the rules"
          title="The numbers a prepaid instrument cannot move."
          description="These rows follow the prepaid payment instrument rules and the card network. They are the same for a five-person workshop and a five-hundred-person company."
        />
        <div className="mt-8">
          <SpecRows rows={FEE_ROWS} />
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Set by the issuer"
            title="What AINOS cannot quote on the issuer’s behalf."
            description="These are the charges and timelines that belong to the licensed issuer. They are published in its schedule of charges before a company is onboarded, and nothing is billed while the programme is in finalisation."
          />
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <SpecRows rows={ISSUER_FEE_ROWS} />
            </div>
            <div className="space-y-4 lg:col-span-5">
              {ISSUER_POINTS.map((point) => (
                <div key={point.title} className="flex min-w-0 gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 ring-1 ring-purple-100">
                    <point.icon className="h-4 w-4 text-[#5b21b6]" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gray-950">{point.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{point.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Worked through"
          title="What cash access costs in a month."
          description="Cash is the one part of a card programme with a visible price, so it is worth showing the arithmetic rather than hiding it in a schedule."
        />
        <dl className="mt-8 divide-y divide-purple-50 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          {FEE_EXAMPLES.map((example) => (
            <div key={example.scenario} className="grid gap-1.5 px-5 py-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-baseline sm:gap-6 sm:px-6">
              <dt className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gray-900">
                <Banknote className="h-4 w-4 shrink-0 text-[#5b21b6]" />
                <span className="min-w-0">{example.scenario}</span>
              </dt>
              <dd className="min-w-0 text-sm leading-relaxed text-gray-600">{example.cost}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-gray-500">
          Worked from the planned charge of ₹25 plus GST per withdrawal and ₹10 plus GST per non-financial request. GST is
          applied by the issuer as a separate line, not bundled into the amount above.
        </p>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Cash access"
                title="Off by default, because most cards never need it."
                description="A card that cannot reach cash cannot be cashed out. Cash access is a deliberate exception for site roles, not a default that finance has to remember to close."
              />
              <Link
                href="/card/spend-controls"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]"
              >
                How the switches work <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-950">Cash stays closed</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  Issued cards arrive with ATM withdrawal off. Sales, marketing and software cards rarely need it, and
                  leaving it closed removes a common misuse path.
                </p>
              </div>
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-950">One card, one allowance</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  Where a site genuinely needs cash, the allowance is opened on that card only, so the monthly ceiling is
                  spent by the role that needs it.
                </p>
              </div>
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:col-span-2">
                <h3 className="text-base font-semibold text-gray-950">Cash is still a recorded payment</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  A withdrawal appears with its fee, its time and its card, and the bill against it is captured in the same
                  place as a card payment. Cash stops being the one line finance cannot reconstruct.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Charges, ceilings and what is still open." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Budget it"
        title="Put the programme in the budget, not in a surprise."
        description="Share the team size and how much of the spend needs cash access, and the plan returns a per-card ceiling and an expected monthly charge."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the spend controls', href: '/card/spend-controls', variant: 'secondary' },
        ]}
      />
    </>
  );
}
