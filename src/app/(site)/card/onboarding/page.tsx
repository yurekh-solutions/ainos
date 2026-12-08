import type { Metadata } from 'next';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { CardSectionLinks, ProgrammeNote } from '@/components/marketing/CardKit';
import { FAQS, ONBOARDING_STEPS, ROLLOUT, USE_CASES } from '@/lib/card-content';

const PATH = '/card/onboarding';
const FAQS_HERE = FAQS.onboarding;

const DOCUMENTS = [
  'Certificate of incorporation or partnership deed',
  'Company PAN',
  'GST registration certificate',
  'Beneficial owner or authorised signatory KYC',
  'Employee KYC completed at the card-issue step',
];

export const metadata: Metadata = pageMetadata({
  title: 'Card Onboarding — KYB, Funding & 30-Day Rollout',
  description:
    'How a company gets a prepaid card programme: KYB documents, wallet funding, employee Full-KYC, department policy templates and a thirty-day rollout plan.',
  path: PATH,
  keywords: [
    'corporate card onboarding India',
    'business KYB documents',
    'prepaid card wallet funding',
    'employee card rollout plan',
  ],
});

export default function CardOnboardingPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': absoluteUrl(PATH),
          url: absoluteUrl(PATH),
          name: 'AINOS corporate card onboarding and rollout',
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
          { name: 'Onboarding', url: absoluteUrl(PATH) },
        ])}
      />

      <PageHero
        eyebrow="Onboarding and rollout"
        title="Four steps to a card, thirty days to the whole team."
        description="The company is verified once. After that each employee completes their own KYC, receives a card under a policy template, and the first month closes with a reconciliation the accountant has already seen."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Corporate card', href: '/card' },
          { name: 'Onboarding', href: PATH },
        ]}
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Compare the alternatives', href: '/card/compare', variant: 'secondary' },
        ]}
        aside={
          <div className="rounded-[1.75rem] border border-purple-100 bg-white p-6 shadow-xl shadow-purple-950/5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">What the company submits</p>
            <ul className="mt-4 space-y-2.5 text-sm text-gray-600">
              {DOCUMENTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-400" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t border-purple-50 pt-4 text-xs leading-relaxed text-gray-500">
              Verification is a one-time business step. Employees complete their own KYC later, at the point a card is
              issued to them.
            </p>
          </div>
        }
      />

      <ProgrammeNote />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="The four steps"
          title="Verification, funding, issuance, policy."
          description="Nothing on a card is active until the business is verified and the wallet is funded — which is also why the issuing partner can move quickly once it is."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {ONBOARDING_STEPS.map((step) => (
            <div key={step.step} className="flex min-w-0 gap-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4c1d95] text-sm font-semibold text-white">
                {step.step}
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-gray-950">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="The first thirty days"
            title="One department at a time, in the order that leaks most."
            description="Each week adds one flow and one policy template, so the finance team learns the controls before the whole company is on them."
          />
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROLLOUT.map((step) => (
              <li key={step.step} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-[11px] font-bold text-purple-700 ring-1 ring-purple-100">
                  {step.step}
                </span>
                <h3 className="mt-4 text-sm font-semibold text-gray-950">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="First departments"
          title="Four places a card replaces a process."
          description="Each one starts with a policy template rather than a blank card."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {USE_CASES.map((useCase) => (
            <article key={useCase.title} className="min-w-0 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-gray-950">{useCase.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{useCase.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Before launch"
                title="What the issuer confirms, not the website."
                description="The programme opens when the issuing partner signs off on the fee card, the KYC flow and the dispute process. Until then these pages stay a specification."
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
              {[
                'Final fee schedule, including ATM charges',
                'KYC flow and document acceptance rules',
                'Dispute and chargeback process for cardholders',
                'Card artwork and the co-branding option',
                'Balance sweep and closure timelines',
                'Support channel for cardholders and admins',
              ].map((item) => (
                <div key={item} className="rounded-2xl border border-gray-100 bg-white p-4 text-sm leading-relaxed text-gray-600">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CardSectionLinks current={PATH} />

      <section className="border-y border-purple-100/70 bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Onboarding, answered." />
          <div className="mt-8 max-w-3xl">
            <FaqList items={FAQS_HERE} />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Register interest"
        title="Bring the documents list to the first call."
        description="If the company is verified and the wallet is funded, the first cards can be issued to the finance team the same week the programme opens."
        actions={[
          { label: 'Register interest', href: '/contact' },
          { label: 'Back to the card overview', href: '/card', variant: 'secondary' },
        ]}
      />
    </>
  );
}
