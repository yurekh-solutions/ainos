import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FileCheck2, Gift, Mail, Palette, Package, Users } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, GiftVisual, ProgrammeNote } from '@/components/marketing/CardKit';
import { FAQS, GIFT_USE_CASES } from '@/lib/card-content';

const PATH = '/card/gift-cards';
const FAQS_HERE = FAQS.gift;

const FLOW = [
  { icon: Gift, title: 'Choose the programme', body: 'A milestone, a festive cycle, a sales contest or a client relationship — each with its own amount and recipient list.' },
  { icon: Users, title: 'Build the recipient list', body: 'HR or operations loads the names and amounts in the dashboard, in one batch rather than one purchase order per person.' },
  { icon: Mail, title: 'Send digital, or order physical', body: 'E-vouchers go by email or SMS; co-branded physical cards are ordered from the same wallet and shipped in bulk.' },
  { icon: FileCheck2, title: 'Keep the record', body: 'The issuance log keeps recipient, amount and date together, which is what perquisite reporting and audit review need.' },
];

export const metadata: Metadata = pageMetadata({
  title: 'AINOS Gift & Reward Cards — Corporate Gifting',
  description:
    'Single-load corporate gift and reward cards for milestones, festive bonuses, contests and client gifting, issued in bulk from one company wallet.',
  path: PATH,
  keywords: ['corporate gift cards India', 'employee reward cards', 'festive gifting cards', 'bulk gift vouchers'],
});

export default function GiftCardsPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS gift and reward cards',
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
          { name: 'Gift cards', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Gift and reward cards"
        title="Recognition that is issued in a minute, not procured in a month."
        description="A single-load card for milestones, festive bonuses, contests and client appreciation. HR and operations issue it from the same wallet as operational spend, and the recipient list stays on record."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Gift cards', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the expense card', href: '/card/corporate-expense-card', variant: 'secondary' },
        ]}
        aside={
          <div className="space-y-4">
            <GiftVisual />
            <div className="rounded-2xl border border-purple-100 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">At a glance</p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-gray-600">
                <li>Single load, no reload, no cash access</li>
                <li>Digital delivery by email or SMS</li>
                <li>Physical co-branded cards ordered in bulk</li>
                <li>Issuance log kept for tax and audit review</li>
              </ul>
            </div>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Where it is used"
          title="Four reasons a company issues a card instead of a voucher."
          description="A card can be branded, delivered instantly, spent where the recipient chooses, and recorded against the person who received it."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {GIFT_USE_CASES.map((useCase) => (
            <article key={useCase.title} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-gray-950">{useCase.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{useCase.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="How it runs"
            title="From the budget line to the recipient."
            description="The same wallet funds operational cards and gifting, so the total outlay is visible in one place rather than spread across a vendor invoice and a reimbursement queue."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FLOW.map((item, index) => (
              <div key={item.title} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                  <item.icon className="h-5 w-5 text-[#5b21b6]" />
                </span>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-400">
                  Step {index + 1}
                </p>
                <h3 className="mt-1 text-sm font-semibold text-gray-950">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-gray-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Compliance"
              title="Gifting is a record-keeping problem before it is a marketing one."
              description="Perquisite reporting needs to know who received what, when and on whose approval. The issuance log answers that without a spreadsheet rebuilt from email threads."
            />
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-purple-100 bg-white p-5">
              <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#5b21b6]" />
              <p className="text-sm leading-relaxed text-gray-600">
                Recipient, amount, issue date, programme and approver stay attached to each card, ready to hand to the
                accountant at year end.
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <Palette className="h-6 w-6 text-[#5b21b6]" />
                <h3 className="mt-4 text-base font-semibold text-gray-950">Co-branded cards</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  The company name can sit on the card artwork for festivals, anniversaries and customer programmes.
                </p>
              </div>
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <Package className="h-6 w-6 text-[#5b21b6]" />
                <h3 className="mt-4 text-base font-semibold text-gray-950">Bulk dispatch</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  One order for the whole list, delivered to the office or mailed to recipients directly, without a purchase
                  order per person.
                </p>
              </div>
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:col-span-2">
                <h3 className="text-base font-semibold text-gray-950">What the card cannot do</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  A gift card is a single-load instrument: it is not reloaded, it carries no cash withdrawal and it is not a
                  substitute for an expense card. Those limits are part of why it works for gifting in the first place.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-8">
          <Link href="/features/people" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]">
            Where rewards sit in AINOS People <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Gifting, answered." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Plan a cycle"
        title="One list, one wallet, one record."
        description="Tell the team the next gifting cycle — Diwali, appraisals or a contest — and the rollout maps the recipient list, the amount per card and the approval step."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Read the rollout plan', href: '/card/onboarding', variant: 'secondary' },
        ]}
      />
    </>
  );
}
