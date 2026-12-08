import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Ban, Camera, FileSpreadsheet, Landmark, RotateCcw, Snowflake, Wallet } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, CardVisual, ProgrammeNote, SpecRows } from '@/components/marketing/CardKit';
import { CARD_LIMITS, FAQS, RECONCILIATION } from '@/lib/card-content';

const PATH = '/card/corporate-expense-card';
const FAQS_HERE = FAQS.expense;

const LIFECYCLE = [
  {
    icon: Wallet,
    title: 'Issue',
    body: 'A virtual card is created in seconds for a person, a trip or a single vendor. The physical RuPay card follows to the office address.',
  },
  {
    icon: Snowflake,
    title: 'Freeze',
    body: 'A misplaced card is paused without being cancelled, so a card found in a jacket pocket can be switched back on.',
  },
  {
    icon: Ban,
    title: 'Block',
    body: 'An offboarded employee loses the card permanently at the same time the workspace access is removed.',
  },
  {
    icon: RotateCcw,
    title: 'Sweep',
    body: 'Unspent balance returns to the company wallet immediately instead of sitting unused on a closed card.',
  },
];

const FUNDING = [
  {
    step: '01',
    title: 'The company funds the wallet',
    body: 'NEFT, RTGS, IMPS or UPI into the AINOS company wallet. One balance, funded from the business account.',
  },
  {
    step: '02',
    title: 'The controller allocates',
    body: 'An administrator moves an amount onto a card, a person, a department or a trip. Employees cannot top themselves up.',
  },
  {
    step: '03',
    title: 'The employee spends inside the rules',
    body: 'The card works at allowed merchants and channels up to the cap. Anything outside the policy is declined at the terminal.',
  },
];

export const metadata: Metadata = pageMetadata({
  title: 'AINOS Corporate Expense Card — Limits & Rules',
  description:
    'Prepaid RuPay corporate cards: ₹2,00,000 balance cap, ₹2,000 per ATM withdrawal, admin-only loading, instant freeze and sweep. Planned under RBI PPI rules.',
  path: PATH,
  keywords: [
    'corporate expense card India',
    'RuPay prepaid corporate card',
    'employee expense card limits',
    'prepaid card balance limit India',
  ],
});

export default function CorporateExpenseCardPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS Corporate Expense Card — limits, ATM rules and reconciliation',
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
          { name: 'Expense card', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Corporate expense card"
        title="A company card with the statutory limits written down."
        description="A RuPay chip card and an instant virtual card, both reloaded by an administrator from the company wallet. The balance cap, ATM allowance and fees below come from the RBI rules for a Full-KYC prepaid instrument, not from a marketing deck."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Expense card', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Compare with a bank card', href: '/card/compare', variant: 'secondary' },
        ]}
        aside={
          <div className="space-y-4">
            <CardVisual />
            <div className="rounded-2xl border border-purple-100 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">At a glance</p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-gray-600">
                <li>₹2,00,000 maximum balance per card</li>
                <li>₹2,000 per ATM withdrawal, switched off by default</li>
                <li>Admin-only loading from the company wallet</li>
                <li>Instant freeze, block and balance sweep</li>
              </ul>
            </div>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Specification"
          title="Limits, fees and who controls the money."
          description="Read as a cardholder would: what the card can hold, what cash access costs, and who is allowed to load it."
        />
        <div className="mt-8">
          <SpecRows rows={CARD_LIMITS} />
        </div>
        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-gray-500">
          Figures follow the RBI Master Directions for prepaid payment instruments and the planned programme schedule. The
          issuing partner confirms the final fee card before any card is activated.
        </p>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Funding"
            title="Money only moves one way."
            description="The company funds, the controller allocates, the employee spends. There is no path for an employee to put money onto their own card."
          />
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {FUNDING.map((step) => (
              <div key={step.step} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-[11px] font-bold text-purple-700 ring-1 ring-purple-100">
                  {step.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-gray-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Cash access"
              title="ATM access is a decision, not a default."
              description="Cash on a company card is where leakage lives, so it stays off until an administrator opens it for a role that genuinely needs it."
            />
            <div className="mt-6 rounded-3xl ainos-surface p-6 text-white">
              <Landmark className="h-6 w-6 text-purple-200" />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-200/80">Per transaction</p>
                  <p className="mt-1 text-2xl font-semibold">₹2,000</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-200/80">Per month</p>
                  <p className="mt-1 text-2xl font-semibold">₹10,000</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-purple-100/80">
                ₹25 plus GST per withdrawal, ₹10 plus GST for a balance enquiry or PIN change. The monthly cap applies across
                the programme, so a single card cannot drain the allowance.
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5b21b6]">Card lifecycle</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {LIFECYCLE.map((item) => (
                <div key={item.title} className="flex gap-3.5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 ring-1 ring-purple-100">
                    <item.icon className="h-4 w-4 text-[#5b21b6]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-950">{item.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-gray-600">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Reconciliation"
            title="From the terminal to the ledger, without a second entry."
            description="A transaction that arrives without its bill is the start of month-end chasing. The pipeline removes that gap."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {RECONCILIATION.map((step) => (
              <div key={step.step} className="flex min-w-0 gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-50 text-[11px] font-bold text-purple-700 ring-1 ring-purple-100">
                  {step.step}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-gray-950">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <Link href="/card/spend-controls" className="inline-flex items-center gap-1.5 font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
              How spend is controlled <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/integrations" className="inline-flex items-center gap-1.5 font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
              Tally and accounting sync <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-white p-5">
              <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[#5b21b6]" />
              <p className="text-sm leading-relaxed text-gray-600">
                The bill prompt fires on the phone right after the payment, while the invoice is still in the employee&apos;s
                hand.
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-white p-5">
              <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-[#5b21b6]" />
              <p className="text-sm leading-relaxed text-gray-600">
                The month exports in a Tally-compatible format, so GST input credit review works from the same records.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Card rules, answered plainly." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Next step"
        title="Start with the spend that leaks fastest."
        description="Tell the team whether fuel, field travel or branch petty cash is the biggest leak. The rollout plans the card and the limits around that one flow first."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the onboarding steps', href: '/card/onboarding', variant: 'secondary' },
        ]}
      />
    </>
  );
}
