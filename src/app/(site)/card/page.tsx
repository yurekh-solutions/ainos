import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CreditCard, ReceiptText, ShieldCheck, Users } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, CardVisual, ProgrammeNote } from '@/components/marketing/CardKit';
import { CARD_PAGES, FAQS, GLOSSARY, HUB_PILLARS, MODULE_ROWS, PROGRAMME_STATUS_SHORT, ROLES } from '@/lib/card-content';

const PATH = '/card';

export const metadata: Metadata = pageMetadata({
  title: 'AINOS Corporate Card & Expense Suite',
  description:
    'Prepaid company cards in the AINOS suite: one funded wallet, merchant locks set before the spend and bills attached at payment. Programme in finalisation.',
  path: PATH,
  keywords: [
    'AINOS corporate card',
    'prepaid company card India',
    'employee expense cards',
    'corporate gift cards India',
    'RBI PPI corporate card',
  ],
});

const FAQS_HERE = FAQS.hub;

export default function CardHubPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          '@id': `${absoluteUrl(PATH)}#product`,
          name: 'AINOS Corporate Card',
          category: 'Prepaid corporate card and expense management',
          description:
            'A prepaid company card programme planned inside the AINOS suite: a funded company wallet, spend limits and merchant locks applied at authorisation, and bills attached at the time of payment.',
          url: absoluteUrl(PATH),
          brand: { '@id': `${absoluteUrl('/')}#brand` },
          manufacturer: { '@id': `${absoluteUrl('/')}#organization` },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS Corporate Card & Expense Suite',
          inLanguage: 'en-IN',
          about: { '@id': `${absoluteUrl(PATH)}#product` },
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
          { name: 'Corporate card', url: absoluteUrl(PATH) },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          '@id': `${absoluteUrl(PATH)}#section`,
          name: 'AINOS corporate card pages',
          itemListElement: [{ href: PATH, label: 'Corporate card overview' }, ...CARD_PAGES].map((page, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: page.label,
            url: absoluteUrl(page.href),
          })),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'DefinedTermSet',
          '@id': `${absoluteUrl(PATH)}#glossary`,
          name: 'Corporate card terms',
          hasDefinedTerm: GLOSSARY.map((entry) => ({
            '@type': 'DefinedTerm',
            name: entry.term,
            description: entry.meaning,
            inDefinedTermSet: `${absoluteUrl(PATH)}#glossary`,
          })),
        }}
      />

      <PageHero
        eyebrow="Corporate card and expenses"
        title="The company card that checks the policy before the money moves."
        description="Two instruments on one funded wallet: a prepaid RuPay card for everyday company spend and a single-load card for rewards and gifting. Limits, merchant categories and channels are decided when the card is issued, not audited three weeks later."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the spend controls', href: '/card/spend-controls', variant: 'secondary' },
        ]}
        aside={
          <div className="space-y-4">
            <CardVisual />
            <p className="text-xs leading-relaxed text-gray-500">{PROGRAMME_STATUS_SHORT}</p>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Why a prepaid rail"
            title="Three reasons the card lives inside the suite."
            description="A card on its own is a payment instrument. A card attached to the records that justify the spend is a control."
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
        <SectionHeading
          eyebrow="Inside the suite"
          title="The card is the settlement rail, not a separate product."
          description="Each module decides what should be spent and the card decides how it is paid, so the record and the payment stay together."
        />
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULE_ROWS.map((row) => (
            <article
              key={row.module}
              className="flex min-w-0 flex-col justify-between rounded-3xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-gray-950">{row.module}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{row.workflow}</p>
              </div>
              <p className="mt-4 rounded-2xl bg-purple-50/70 px-3.5 py-3 text-xs leading-relaxed text-purple-900">
                {row.card}
              </p>
            </article>
          ))}
        </div>
        <Link
          href="/card/integrations"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]"
        >
          See how each module uses the card <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Built for review"
              title="Three things finance keeps asking for."
              description="Prepaid funding, evidence at the moment of spend, and a trail that reaches the books without a second clean-up."
            />
          </div>
          <div className="space-y-3 lg:col-span-7">
            {[
              {
                icon: ShieldCheck,
                title: 'No credit underwriting',
                body: 'A verified company funds a wallet and issues cards. There is no credit score, business vintage or fixed deposit standing between the finance team and a controlled card.',
              },
              {
                icon: ReceiptText,
                title: 'The bill is captured when it is printed',
                body: 'The employee photographs the GST bill against that line item straight after paying, so the month closes with evidence instead of reminders.',
              },
              {
                icon: CreditCard,
                title: 'One balance to read',
                body: 'Every card, department and unspent allocation sits on one wallet, so “how much is out there” is a single figure and not a set of vendor statements.',
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                  <item.icon className="h-5 w-5 text-[#5b21b6]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-950">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="Who holds the card"
          title="Four roles, four different jobs."
          description="A card programme fails when everybody has the same rights. Funding, policy, spending and bookkeeping are separated on purpose."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map((item) => (
            <article key={item.role} className="flex min-w-0 flex-col rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                <Users className="h-5 w-5 text-[#5b21b6]" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-gray-950">{item.role}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="glossary" className="scroll-mt-24 border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Plain terms"
            title="The words on this page, defined."
            description="Card programmes are described in a vocabulary borrowed from the networks and the regulator. These are the six terms that change how a card behaves."
          />
          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            {GLOSSARY.map((entry) => (
              <div key={entry.term} className="min-w-0 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <dt className="text-sm font-semibold text-[#4c1d95]">{entry.term}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-gray-600">{entry.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Questions"
            title="What finance teams ask first."
            description="The answers below reflect the planned specification. Anything the issuer confirms will be published here before launch."
          />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Programme updates"
        title="Tell us the spend you need to control first."
        description="Fleet fuel, field sales, branch petty cash or software subscriptions — the team will map your first thirty days and tell you what the issuer needs before a card is issued."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Come back to onboarding', href: '/card/onboarding', variant: 'secondary' },
        ]}
      />
    </>
  );
}
