import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Ban, ClipboardList, RefreshCcw, ShieldCheck, Snowflake, UserCheck } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, CardVisual, ProgrammeNote } from '@/components/marketing/CardKit';
import { FAQS, SAFETY_CONTROLS, SECURITY_STEPS } from '@/lib/card-content';

const PATH = '/card/security';
const FAQS_HERE = FAQS.security;

const STEP_ICONS = [ClipboardList, Snowflake, Ban, RefreshCcw];

const DUTIES = [
  {
    icon: UserCheck,
    title: 'Finance loads the money',
    body: 'Only a finance controller or company admin can move funds from the verified bank account into the wallet, and from the wallet onto a card.',
  },
  {
    icon: ShieldCheck,
    title: 'An admin owns the policy',
    body: 'The same admin sets ceilings, categories and channels, and can freeze any card without waiting for the issuer or the bank.',
  },
  {
    icon: ClipboardList,
    title: 'The record answers the audit',
    body: 'Who issued the card, who changed the limit, who froze it and when — all written to the card history rather than remembered.',
  },
];

const DISPUTE = [
  {
    step: '01',
    title: 'Freeze first',
    body: 'The card is frozen before the paperwork starts. Stopping further payments matters more than documenting the last one.',
  },
  {
    step: '02',
    title: 'Raise it with the issuer',
    body: 'A disputed transaction goes to the issuer through the card network’s dispute process, with the bill, the time and the amount attached.',
  },
  {
    step: '03',
    title: 'The issuer decides',
    body: 'The licensed issuer rules on the dispute under network rules. AINOS keeps the case and its history visible in the workspace while it runs.',
  },
];

export const metadata: Metadata = pageMetadata({
  title: 'AINOS Card Security — Freeze, Block, Dispute',
  description:
    'How an AINOS corporate card is protected: instant freeze, permanent block and replacement, admin-only loading and a written history of every setting.',
  path: PATH,
  keywords: ['corporate card security', 'freeze business card', 'lost company card India', 'card dispute process'],
});

export default function CardSecurityPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS corporate card security and disputes',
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
          { name: 'Security', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Security and disputes"
        title="Freeze first. The paperwork can wait an hour."
        description="A lost card is a timing problem, not a documentation problem. An administrator can stop payments on a card in seconds, keep the balance where it is, and decide afterwards whether the card comes back or gets replaced."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Security', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'See the spend controls', href: '/card/spend-controls', variant: 'secondary' },
        ]}
        aside={
          <div className="space-y-4">
            <CardVisual />
            <div className="rounded-2xl border border-purple-100 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">What protection exists</p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-gray-600">
                <li>Freeze and unfreeze without cancelling the card</li>
                <li>Permanent block with a replacement issued to the same holder</li>
                <li>Admin-only loading, with no employee top-ups</li>
                <li>Every limit change written to the card history</li>
              </ul>
            </div>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="When a card goes missing"
          title="Four moves, in this order."
          description="Freezing is reversible and blocking is not, so the sequence matters: stop the spending, then decide whether the card is coming back."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SECURITY_STEPS.map((item, index) => {
            const Icon = STEP_ICONS[index] ?? ShieldCheck;
            return (
              <div key={item.title} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                  <Icon className="h-5 w-5 text-[#5b21b6]" />
                </span>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-400">{item.step}</p>
                <h3 className="mt-1 text-sm font-semibold text-gray-950">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-gray-600">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Built into the card"
            title="Six controls that are already on before anything goes wrong."
            description="Most card losses are not fraud, they are a rule that was never set. These controls live on the card itself, so protection does not depend on someone remembering to check a report."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SAFETY_CONTROLS.map((control) => (
              <article key={control.title} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <ShieldCheck className="h-5 w-5 text-[#5b21b6]" />
                <h3 className="mt-4 text-base font-semibold text-gray-950">{control.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{control.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Separation of duties"
              title="The person who spends is not the person who loads the card."
              description="A prepaid programme is only as controlled as the split between funding, policy and spending. Each of those sits with a different role."
            />
            <Link
              href="/card/onboarding"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]"
            >
              Who is verified at onboarding <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-4 lg:col-span-7">
            {DUTIES.map((duty) => (
              <div key={duty.title} className="flex min-w-0 gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 ring-1 ring-purple-100">
                  <duty.icon className="h-4 w-4 text-[#5b21b6]" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-gray-950">{duty.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{duty.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Disputes"
            title="What happens when a payment is wrong."
            description="A duplicated charge or a transaction nobody recognises goes to the issuer, because a licensed issuer owns the dispute process. AINOS keeps the evidence and the history in one place while it runs."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {DISPUTE.map((item) => (
              <article key={item.step} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-400">Step {item.step}</p>
                <h3 className="mt-2 text-base font-semibold text-gray-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Lost cards, disputes and who can see what." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Next step"
        title="Write the escalation before you need it."
        description="Tell the team who can freeze a card and who owns the issuer relationship, and the rollout writes it into the onboarding checklist."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Read the rollout plan', href: '/card/onboarding', variant: 'secondary' },
        ]}
      />
    </>
  );
}
