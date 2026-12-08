import type { Metadata } from 'next';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, ProgrammeNote } from '@/components/marketing/CardKit';
import { FAQS, HUB_PILLARS, MATRIX_ROWS } from '@/lib/card-content';

const PATH = '/card/compare';
const FAQS_HERE = FAQS.compare;

export const metadata: Metadata = pageMetadata({
  title: 'AINOS Corporate Card vs Bank Cards',
  description:
    'Why a prepaid company card differs from a bank corporate credit card and a standalone expense tool: eligibility, when spend stops and what shares the login.',
  path: PATH,
  keywords: [
    'corporate card comparison India',
    'prepaid vs credit corporate card',
    'expense tool vs company card',
    'corporate card for startups India',
  ],
});

export default function CardComparePage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS corporate card compared with bank cards and expense tools',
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
          { name: 'Compare', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Compare"
        title="Three ways to give a team a card, and what each one costs you in control."
        description="A bank corporate credit card lends money and audits afterwards. A standalone expense tool records what already happened. A prepaid card on the business suite funds first and decides at the terminal."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Compare', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the spend controls', href: '/card/spend-controls', variant: 'secondary' },
        ]}
        aside={
          <div className="rounded-[1.75rem] border border-purple-100 bg-white p-6 shadow-xl shadow-purple-950/5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">Short answer</p>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              A prepaid card is the better instrument when the constraint is trust and visibility rather than working-capital
              credit. The company funds the wallet, so no credit underwriting stands between a verified business and a
              controlled card.
            </p>
            <ul className="mt-4 space-y-2 border-t border-purple-50 pt-4 text-xs leading-relaxed text-gray-600">
              <li>Prepaid: control before the payment</li>
              <li>Bank credit card: float now, recovery later</li>
              <li>Expense tool: record after the payment</li>
            </ul>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Where the difference shows"
          title="Five dimensions that decide the fit."
          description="Read across a row to see how the same requirement is answered by each route."
        />

        <div className="mt-8 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <div className="hidden grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-5 bg-[#fbfaff] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-purple-700 lg:grid">
            <span>Dimension</span>
            <span>Bank credit card</span>
            <span>Expense tool</span>
            <span>AINOS card</span>
          </div>
          <div className="divide-y divide-purple-50">
            {MATRIX_ROWS.map((row) => (
              <div
                key={row.dimension}
                className="grid gap-3 px-5 py-5 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-5 lg:px-6"
              >
                <p className="text-sm font-semibold text-gray-950">{row.dimension}</p>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-400 lg:hidden">
                    Bank credit card
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{row.bank}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-400 lg:hidden">
                    Expense tool
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{row.saas}</p>
                </div>
                <div className="min-w-0 rounded-xl bg-purple-50/60 px-3 py-2 lg:bg-transparent lg:px-0 lg:py-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-purple-500 lg:hidden">
                    AINOS card
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed font-medium text-purple-900">{row.card}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-gray-500">
          Bank and expense-tool columns describe how that category of product generally works; specific terms change between
          providers and should be confirmed with them. The AINOS column reflects the planned programme specification.
        </p>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="The three arguments"
            title="What a prepaid rail actually changes."
            description="None of these are card features on their own. They are the reason the card belongs to the suite."
          />
          <ol className="mt-8 grid gap-4 lg:grid-cols-3">
            {HUB_PILLARS.map((pillar, index) => (
              <li key={pillar.title} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-[11px] font-bold text-purple-700 ring-1 ring-purple-100">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-4 text-base font-semibold leading-snug text-gray-950">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{pillar.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-gray-950">Choose a bank corporate credit card if…</h3>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-gray-600">
              <li>The business wants thirty to sixty days of working-capital float on spend.</li>
              <li>The finance team already reconciles a bank statement every month.</li>
              <li>Card rewards or credit limits matter more than controlling the category of spend.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-purple-200 bg-purple-50/60 p-6">
            <h3 className="text-base font-semibold text-gray-950">Choose a prepaid card on the suite if…</h3>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-gray-700">
              <li>Cards need to be issued to field teams this month, without a credit process.</li>
              <li>The leaks are fuel, petty cash, travel or subscriptions rather than a cash-flow gap.</li>
              <li>You want the payment, the bill and the ledger entry in one place.</li>
            </ul>
          </div>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Choosing between the options." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Decide with the numbers"
        title="Put next quarter’s card spend on the table."
        description="The team can compare the cost of your current cards, the leakage you already see and the proposed limit structure before anything is issued."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Read the specification', href: '/card/corporate-expense-card', variant: 'secondary' },
        ]}
      />
    </>
  );
}
