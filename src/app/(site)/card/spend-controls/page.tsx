import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Camera, Lock, MapPin, SlidersHorizontal, Snowflake, ToggleRight } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, CardVisual, ProgrammeNote } from '@/components/marketing/CardKit';
import { FAQS, SPEND_CONTROLS } from '@/lib/card-content';

const PATH = '/card/spend-controls';
const FAQS_HERE = FAQS.controls;

const CONTROL_ICONS = [SlidersHorizontal, MapPin, ToggleRight, Lock, Snowflake, Camera];

export const metadata: Metadata = pageMetadata({
  title: 'Card Spend Controls — Before the Money Moves',
  description:
    'Per-transaction and monthly caps, merchant category locks, channel switches and instant freeze. Policy applied at the terminal, not in a month-end audit.',
  path: PATH,
  keywords: [
    'corporate card spend controls',
    'merchant category code lock',
    'employee card limits India',
    'card policy controls',
  ],
});

export default function SpendControlsPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS card spend controls',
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
          { name: 'Spend controls', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Spend controls"
        title="Set the rule once. The terminal enforces it every time."
        description="A card rule is only useful if it runs before settlement. Limits, merchant categories and channels are attached to the card, so an out-of-policy payment is declined at the counter rather than discovered in a statement."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Spend controls', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Read the expense card rules', href: '/card/corporate-expense-card', variant: 'secondary' },
        ]}
        aside={
          <div className="space-y-4">
            <CardVisual />
            <div className="rounded-2xl border border-purple-100 bg-white p-4 text-xs leading-relaxed text-gray-600">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">Policy example</p>
              <p className="mt-2">
                Driver card · fuel and toll only · ₹1,200 a day · online payments off · ATM cash up to ₹2,000 per withdrawal.
              </p>
            </div>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="The control set"
          title="Six rules that decide the outcome of a payment."
          description="Each one is configured per card, and each one can differ by department, role or trip."
        />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {SPEND_CONTROLS.map((control, index) => {
            const Icon = CONTROL_ICONS[index] ?? SlidersHorizontal;
            return (
              <article key={control.title} className="flex min-w-0 flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                    <Icon className="h-5 w-5 text-[#5b21b6]" />
                  </span>
                  <span className="shrink-0 rounded-full bg-gray-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500 ring-1 ring-gray-100">
                    {control.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-950">{control.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{control.body}</p>
                <p className="mt-4 border-t border-purple-50 pt-3 text-xs leading-relaxed text-purple-900">{control.detail}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Two ways to learn about a problem"
            title="The difference is who finds it first."
            description="Both columns describe the same ₹40,000 of out-of-policy spend. Only one of them still has the money in the bank."
          />
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <div className="min-w-0 rounded-3xl border border-gray-200 bg-white p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500">Reactive</p>
              <h3 className="mt-2 text-base font-semibold text-gray-950">Post-spend review</h3>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-gray-600">
                <li>The card clears the payment, whatever the merchant.</li>
                <li>The statement arrives at the end of the cycle.</li>
                <li>Finance asks for the bill, which has been lost.</li>
                <li>The recovery conversation happens weeks after the money left.</li>
              </ul>
            </div>
            <div className="min-w-0 rounded-3xl ainos-surface p-6 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-200">Preventive</p>
              <h3 className="mt-2 text-base font-semibold">Authorisation-layer control</h3>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-purple-100/85">
                <li>The category and the ceiling are checked at the terminal.</li>
                <li>A payment outside the rule is declined and logged.</li>
                <li>The exception is visible the same day, with the merchant named.</li>
                <li>The rule is adjusted once, and every card of that type follows.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <SectionHeading
              eyebrow="Exceptions"
              title="A declined payment is information, not a failure."
              description="Every decline is a data point about how the team actually spends. That is how a policy gets sharper in the second month."
            />
            <div className="mt-7 space-y-3">
              {[
                {
                  title: 'Decline reasons are recorded',
                  body: 'Category, ceiling, channel and geography are separated, so an admin knows which rule to change instead of loosening all of them.',
                },
                {
                  title: 'One-off approval without a policy change',
                  body: 'A single purchase can be allowed for one card and one window, which keeps the standing rule intact.',
                },
                {
                  title: 'Changes are written to the audit trail',
                  body: 'Who raised the limit, for which card and when stays on record next to the transactions it affected.',
                },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <p className="text-sm font-semibold text-gray-950">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-[1.75rem] border border-purple-100 bg-[#fbfaff] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">Starting templates</p>
              <h3 className="mt-2 text-base font-semibold text-gray-950">Four cards, four policies</h3>
              <div className="mt-5 overflow-hidden rounded-2xl border border-purple-100 bg-white">
                {[
                  { role: 'Field sales', rule: 'Travel, lodging, dining · monthly ceiling · bill photo required' },
                  { role: 'Fleet driver', rule: 'Fuel and toll · daily ceiling · online off · ATM cash inside the cap' },
                  { role: 'Branch manager', rule: 'Local vendors and utilities · replaces the petty cash box' },
                  { role: 'IT procurement', rule: 'One virtual card per vendor · fixed monthly ceiling' },
                ].map((row, index) => (
                  <div
                    key={row.role}
                    className={`min-w-0 px-4 py-3.5 ${index > 0 ? 'border-t border-purple-50' : ''}`}
                  >
                    <p className="text-sm font-semibold text-gray-950">{row.role}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{row.rule}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-gray-500">
                Treasury, plant and field-service roles get their own templates during onboarding rather than a copy of the
                sales card.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-8">
          <Link
            href="/features/finance"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]"
          >
            Where these expenses land in AINOS Finance <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Control questions, answered." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Design the policy"
        title="Start from the rule that failed last quarter."
        description="Bring the spend category that caused the most friction — fuel, travel, subscriptions, petty cash — and the team will draft the limits, categories and channels around it."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the card specification', href: '/card/corporate-expense-card', variant: 'secondary' },
        ]}
      />
    </>
  );
}
