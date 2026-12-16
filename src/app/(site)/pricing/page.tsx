import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Check,
} from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { LeadForm } from '@/components/marketing/LeadForm';
import { ContactLinkPair } from '@/components/marketing/ContactLinks';
import CurrencyPicker from '@/components/marketing/CurrencyPicker';
import OnePriceCard from '@/components/marketing/OnePriceCard';
import WorkspacePricingGrid from '@/components/marketing/WorkspacePricingGrid';
import { COUNTRY_PRICING } from '@/lib/pricing-currencies';
import { WORKSPACE_OFFERINGS } from '@/lib/workspace-pricing';
import { CHANGE_PLAN, CREDITS, CUSTOM_PLAN, PER_TOOL, PRICING, TRIAL } from '@/lib/faqs';

export const metadata: Metadata = pageMetadata({
  title: 'Pricing — AINOS One, Single Workspaces and AI Studio',
  description:
    'AINOS pricing: AINOS One includes every app and AI Studio for ₹2,999 per month in India, and every single suite is ₹2,999 per seat per month. 14-day trial.',
  path: '/pricing',
  keywords: ['AINOS pricing', 'agentic business suite pricing', 'business software price India', 'GST billing software pricing', 'ERP subscription India', 'CRM price per month', 'accounting software per seat pricing', 'individual business app pricing'],
});

const ONE_PRICE = 2999;
const TRIAL_DAYS = 14;

const COMPARISON = [
  { feature: 'GST invoicing and accounting', one: true, custom: true },
  { feature: 'CRM, Inventory, People, Campaigns, Desk and Projects', one: true, custom: true },
  { feature: 'AI Studio tools and the AI assistant', one: true, custom: true },
  { feature: 'One connected workspace and shared reporting', one: true, custom: true },
  { feature: 'Role-based team access', one: true, custom: true },
  { feature: 'Multi-branch operations', one: false, custom: true },
  { feature: 'Custom integrations and API access', one: false, custom: true },
  { feature: 'Dedicated account management and migration planning', one: false, custom: true },
];

const PRICING_FAQS = [TRIAL, PRICING, PER_TOOL, CREDITS, CUSTOM_PLAN, CHANGE_PLAN];

function CellValue({ value }: { value: boolean | string }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center rounded-full bg-green-50 p-1 text-green-700">
        <Check className="h-4 w-4" />
      </span>
    );
  }
  if (value === false) {
    return <span className="text-sm text-gray-300">—</span>;
  }
  return <span className="text-sm font-medium text-gray-700">{value}</span>;
}

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: 'AINOS Business Suite',
          description:
            'A connected business suite with GST billing, accounting, CRM, inventory, people, marketing, projects, helpdesk and AI tools.',
          brand: { '@type': 'Brand', name: 'AINOS' },
          url: absoluteUrl('/pricing'),
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'INR',
            lowPrice: ONE_PRICE,
            highPrice: ONE_PRICE,
            offerCount: COUNTRY_PRICING.length,
            offers: COUNTRY_PRICING.map((country) => ({
              '@type': 'Offer',
              priceCurrency: country.currency,
              price: country.price,
              availability: 'https://schema.org/InStock',
              url: absoluteUrl('/pricing'),
            })),
            availability: 'https://schema.org/InStock',
            url: absoluteUrl('/pricing'),
          },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'AINOS single workspace pricing',
          itemListElement: WORKSPACE_OFFERINGS.map((offering, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': 'Product',
              name: offering.label,
              brand: { '@type': 'Brand', name: 'AINOS' },
              url: absoluteUrl('/pricing'),
              offers: {
                '@type': 'Offer',
                priceCurrency: 'INR',
                price: offering.monthlyInr,
                availability: 'https://schema.org/InStock',
                url: absoluteUrl('/pricing'),
              },
            },
          })),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: PRICING_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', url: absoluteUrl('/') },
          { name: 'Pricing', url: absoluteUrl('/pricing') },
        ])}
      />

      <PageHero
        eyebrow="Pricing"
        title="One platform. One price. Everything included."
        description="AINOS One includes every business app and AI Studio in one subscription, priced for your region. A 14-day trial opens the complete suite first, and single workspaces are priced per seat below."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Pricing', href: '/pricing' },
        ]}
        actions={[
          { label: 'Start 14-day trial', href: '/auth/register' },
          { label: 'Talk to the team', href: '/contact', variant: 'secondary' },
        ]}
        image="/art/ainos/pricing-tiers.webp"
        imageAlt="Three AINOS plan cards filled with dashboard charts, checklists and credit tokens, with the middle plan highlighted in deep violet"
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <p className="text-sm font-medium text-gray-500">Country &amp; currency</p>
          <CurrencyPicker />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <OnePriceCard trialDays={TRIAL_DAYS} />

          <article className="flex flex-col rounded-[1.75rem] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
              <Building2 className="h-5 w-5 text-[#5b21b6]" />
            </span>
            <p className="mt-5 text-sm font-semibold text-gray-500">Custom</p>
            <h2 className="mt-1 text-[21px] font-semibold tracking-tight text-gray-950">For a larger operation</h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Map a group, multi-branch structure or custom integration before migration. The team will scope the apps,
              access model and rollout with you.
            </p>
            <div className="mt-6">
              <span className="text-4xl font-bold tracking-tight text-gray-950">Let&apos;s scope it</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-gray-600">
              {[
                'Multi-branch operations',
                'Custom integrations and API access',
                'Dedicated account management',
                'Migration planning with your team',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="#quote"
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:border-purple-200 hover:bg-purple-50"
            >
              Contact sales <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        </div>
      </section>

      <section className="border-t border-gray-100 bg-gray-50/60 py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Single tools"
            title="Need one workspace first?"
            description="Every suite is available on its own at ₹2,999 per seat per month in India, the same monthly price as the full AINOS One suite. Annual billing charges 10 months for the year, and the 14-day trial opens whichever suite you pick."
          />
          <WorkspacePricingGrid />
          <p className="mt-6 text-sm leading-relaxed text-gray-600">
            AI actions are metered in credits: 1 credit = $0.01, with top-up packs from $1.50 for 100 credits to $60 for
            10,000 credits. AINOS One includes every workspace above for the same ₹2,999 a month, so the full suite
            carries the best value for any team.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Compare"
            title="What the subscription covers."
            description="One subscription covers the whole suite. Custom adds the structure larger operations need."
          />
          <div className="mt-8 overflow-x-auto rounded-3xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70">
                  <th scope="col" className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
                    Capability
                  </th>
                  <th scope="col" className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#4c1d95]">
                    AINOS One
                  </th>
                  <th scope="col" className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
                    Custom
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {COMPARISON.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row" className="px-5 py-4 text-sm font-medium text-gray-800">
                      {row.feature}
                    </th>
                    <td className="px-5 py-4 text-center">
                      <CellValue value={row.one} />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <CellValue value={row.custom} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-gray-500">
            Plan capabilities can change as the product develops. The billing page shows the current selection before
            activation.
          </p>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Billing"
              title="Choose, review, activate."
              description="No surprise checkout flow. You can see the app selection and total before activation, and change the selection as the team changes."
            />
          </div>
          <div className="lg:col-span-7">
            <ol className="space-y-3">
              {[
                ['01', 'Start with AINOS One', 'One subscription covers every app and AI Studio for the whole team.'],
                ['02', 'Review the monthly total', 'The price is shown in your local currency before you confirm — one line, no per-app arithmetic.'],
                ['03', 'Activate and invite the team', 'Once active, invite the people who need access and assign the right roles.'],
              ].map(([step, title, description]) => (
                <li key={step} className="flex gap-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-50 text-xs font-bold text-[#5b21b6]">
                    {step}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-gray-950">{title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          </div>
        </div>
      </section>

      <section className="border-t border-gray-100 bg-gray-50/60 py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:gap-12 px-4 sm:px-6 lg:px-8">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow="Pricing questions"
              title="The details teams ask before switching."
              description="One subscription, the full suite. These cover the usual path."
            />
            <Link href="/faq" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#5b21b6]">
              Read all FAQs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-8">
            <FaqList items={PRICING_FAQS} />
          </div>
        </div>
      </section>

      <section id="quote" className="border-t border-gray-100 bg-white py-12 scroll-mt-24 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Plan sizing"
              title="Get the number for your team, not a range."
              description="Seat counts, which workspaces you actually need and whether annual billing is cheaper can be answered in one reply if the setup is described."
            />
            <p className="mt-6 text-sm leading-relaxed text-gray-600">
              Include how many people need access, which workflows are live today and what you pay for now. The reply
              names the plan, the monthly figure and what the 14-day trial covers.
            </p>
          </div>
          <div className="lg:col-span-7">
            <LeadForm
              intent="Pricing question"
              title="Ask about a plan"
              description="One form, one reply from a person. No call has to be booked to get a price."
              submitLabel="Send enquiry"
            />
            {/* A price question is the fastest call to answer out loud, and the
                visitor closest to buying is the one holding a phone. */}
            <ContactLinkPair place="pricing" className="mt-5" />
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Start with the full picture"
        title="Use the trial to test the connected workflow."
        description="Line up the tools you already pay for next to the plan, then test the workflow that decides it."
        actions={[
          { label: 'Start 14-day trial', href: '/auth/register' },
          { label: 'Ask a question', href: '/contact#enquiry', variant: 'secondary' },
        ]}
      />
    </>
  );
}
