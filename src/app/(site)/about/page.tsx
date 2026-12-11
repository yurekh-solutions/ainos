import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Boxes,
  Calculator,
  CircleAlert,
  Contact2,
  HeartHandshake,
  Layers,
  MapPin,
  Megaphone,
  ReceiptText,
  ShieldCheck,
  Users,
  Workflow,
} from 'lucide-react';
import { pageMetadata, absoluteUrl, SITE_URL } from '@/lib/seo';
import { SEO_SUITES } from '@/lib/seo-catalog';
import { COMPANY } from '@/lib/site-content';
import { NOT_AINOS_INC_FACTS } from '@/lib/faqs';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, PageHero, SectionHeading } from '@/components/marketing/PageHero';

export const metadata: Metadata = pageMetadata({
  title: 'About AINOS — Built by Yurekh Solutions, Mumbai',
  description:
    'AINOS is built and run by Yurekh Solutions Private Limited in Mumbai: who the team is, what the agentic business suite covers, and how it is licensed.',
  path: '/about',
  keywords: ['about AINOS', 'Yurekh Solutions Private Limited', 'Indian agentic business suite company', 'business suite India'],
});

const TOOL_COUNT = SEO_SUITES.reduce((total, suite) => total + suite.tools.length, 0);

const CORE_SUITES = [
  {
    icon: ReceiptText,
    title: 'Finance and GST billing',
    description: 'GST invoices, quotes, expenses, payment tracking and Tally-ready exports in one ledger.',
    href: '/features/finance',
  },
  {
    icon: Calculator,
    title: 'Accounting',
    description: 'Day book, profit reports, bank accounts, GST summaries and credit or debit notes.',
    href: '/features/accounting',
  },
  {
    icon: Contact2,
    title: 'CRM and sales',
    description: 'Leads, deals, follow-ups and customer history connected to the invoices they generate.',
    href: '/features/crm',
  },
  {
    icon: Boxes,
    title: 'Inventory and supply chain',
    description: 'Products, stock, warehouses, purchase orders and sales orders without spreadsheet reconciliation.',
    href: '/features/supply-chain',
  },
  {
    icon: Users,
    title: 'People and payroll',
    description: 'Employees, attendance, leave, payroll and compliance records for the team that runs the work.',
    href: '/features/people',
  },
  {
    icon: Megaphone,
    title: 'Marketing and AI',
    description: 'Campaigns, blogs, social content, SEO workflows and an AI studio inside the same workspace.',
    href: '/features/marketing',
  },
];

const PRINCIPLES = [
  {
    icon: Layers,
    title: 'One source of truth',
    description:
      'A customer, product or invoice should exist once. Every module reads the same record instead of asking the team to reconcile copies.',
  },
  {
    icon: ReceiptText,
    title: 'Compliance built in',
    description:
      'GST splits, HSN and SAC codes, multi-currency amounts, Tally-compatible exports and compliance-ready documents are part of the product, not an afterthought.',
  },
  {
    icon: Workflow,
    title: 'Calm, not crowded',
    description:
      'The workspace is organised around the work a team does each day. Features are added to reduce steps, not to make the menu longer.',
  },
  {
    icon: ShieldCheck,
    title: 'Access with intent',
    description:
      'Company-scoped data and role-based access let an owner, accountant, salesperson and operator work from the same system without sharing one login.',
  },
  {
    icon: HeartHandshake,
    title: 'Partnership over lock-in',
    description:
      'Business data should remain exportable. AINOS supports document export and Tally-compatible workflows so customers are not trapped by their records.',
  },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'About AINOS',
          description:
            'AINOS is a unified business suite from Yurekh Solutions Private Limited, connecting finance, GST, CRM, inventory, people, marketing and AI for businesses worldwide.',
          url: absoluteUrl('/about'),
          mainEntity: { '@id': `${SITE_URL}/#organization` },
          publisher: { '@id': `${SITE_URL}/#organization` },
          inLanguage: 'en-IN',
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', url: absoluteUrl('/') },
          { name: 'About', url: absoluteUrl('/about') },
        ])}
      />

      <PageHero
        eyebrow="About AINOS"
        title="One agentic system should replace seven disconnected tools."
        description="AINOSSUITE (ainossuite.com) is built by Yurekh Solutions Private Limited. Every app works from the same customer, product and money records."
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'About', href: '/about' },
        ]}
        actions={[
          { label: 'Explore the platform', href: '/features' },
          { label: 'Talk to the team', href: '/contact', variant: 'secondary' },
        ]}
        image="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&h=800&fit=crop&q=80"
        imageAlt="Business analytics dashboard and data visualization for enterprise management"
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Why AINOS exists"
              title="The business grew. The systems did not grow with it."
              description="Most teams do not choose five disconnected tools. It happens one spreadsheet, one app and one group chat at a time."
            />
          </div>
          <div className="space-y-5 text-base leading-relaxed text-gray-600 lg:col-span-7">
            <p>
              A customer is created in the CRM, copied into the billing tool, then emailed again from accounts. Stock sits
              in a warehouse sheet, payroll with an accountant, marketing in another login. Every transfer produces
              another copy of the same fact.
            </p>
            <p>
              AINOS was built on a simpler premise: the customer, product, invoice and team record should serve every
              department. A closed deal reaches accounts without retyping. A raised invoice updates stock and
              receivables. The founder dashboard describes one business.
            </p>
            <p>
              That is why the suite is modular without being fragmented. A team can begin with finance, add CRM as sales
              grows and bring in people or inventory later, while the workspace stays connected. The aim is not another
              dashboard to operate. It is fewer places to look, with agents carrying the routine work.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="What we build"
            title="A connected suite for the work that runs the company."
            description="Each suite solves a department-level problem. The value is in what they share: customers, products, money and accountability."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_SUITES.map((suite) => (
              <Link
                key={suite.title}
                href={suite.href}
                className="group flex flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg hover:shadow-purple-950/5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100 transition-colors group-hover:bg-[#4c1d95]">
                  <suite.icon className="h-5 w-5 text-[#5b21b6] transition-colors group-hover:text-white" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-950">{suite.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{suite.description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6]">
                  Explore suite <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-8">
            <Link
              href="/features"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]"
            >
              See all {SEO_SUITES.length} suites and {TOOL_COUNT} tools <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] border border-purple-100 bg-white p-6 shadow-sm sm:p-9">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                <CircleAlert className="h-5 w-5 text-[#5b21b6]" />
              </span>
              <SectionHeading
                eyebrow="Brand clarity"
                title="Which AINOS is this?"
                description="Search results mix two unrelated companies under one name. They are not connected, and this page states the difference in one place."
              />
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-gray-100">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">AINOS by Yurekh Solutions compared with Ainos Inc.</caption>
                <thead className="bg-[#fbfaff] text-xs uppercase tracking-[0.12em] text-gray-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold sm:px-5">&nbsp;</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[#4c1d95] sm:px-5">AINOS — this site</th>
                    <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Ainos Inc.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {NOT_AINOS_INC_FACTS.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="px-4 py-3.5 align-top text-xs font-semibold uppercase tracking-[0.1em] text-gray-500 sm:px-5">
                        {row.label}
                      </th>
                      <td className="px-4 py-3.5 align-top text-gray-900 sm:px-5">{row.ainos}</td>
                      <td className="px-4 py-3.5 align-top text-gray-600 sm:px-5">{row.other}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gray-600">
              If a listing, review or article about “AINOS” mentions a Nasdaq ticker, drone inspection or
              Amarillo Biosciences, it is describing the other company. Everything on{' '}
              <span className="font-semibold text-[#4c1d95]">ainossuite.com</span> is operated by{' '}
              {COMPANY.legalName}.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <SectionHeading
                eyebrow="How we work"
                title="Principles that decide what ships."
                description="A product becomes difficult to trust when every new feature invents its own rules. These are the constraints we keep."
              />

              {/* Fills the empty half of the column with what the product is, at a glance. */}
              <div className="mt-8 rounded-3xl border border-purple-100 bg-[#fbf9ff] p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5b21b6]">AINOS at a glance</p>

                <dl className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <dd className="text-[26px] font-semibold leading-none tracking-tight text-[#4c1d95]">
                      {SEO_SUITES.length}
                    </dd>
                    <dt className="mt-1.5 text-xs font-medium text-gray-500">Suites</dt>
                  </div>
                  <div>
                    <dd className="text-[26px] font-semibold leading-none tracking-tight text-[#4c1d95]">
                      {TOOL_COUNT}
                    </dd>
                    <dt className="mt-1.5 text-xs font-medium text-gray-500">Tools inside them</dt>
                  </div>
                </dl>

                <div className="mt-4 space-y-2.5 border-t border-purple-100 pt-4">
                  <p className="flex items-start gap-2 text-sm text-gray-700">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5b21b6]" />
                    {COMPANY.location}
                  </p>
                  <p className="flex items-start gap-2 text-sm text-gray-700">
                    <ReceiptText className="mt-0.5 h-4 w-4 shrink-0 text-[#5b21b6]" />
                    GST invoices, e-invoice fields and Tally exports built in
                  </p>
                  <p className="flex items-start gap-2 text-sm text-gray-700">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#5b21b6]" />
                    One login for the owner, accountant and sales team
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-purple-100 pt-4">
                  <Link
                    href="/features"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] transition-colors hover:text-[#4c1d95]"
                  >
                    See the suites <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/contact"
                    className="text-sm font-medium text-gray-600 transition-colors hover:text-[#4c1d95]"
                  >
                    Talk to us
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {PRINCIPLES.map((principle, index) => (
              <div
                key={principle.title}
                className={`rounded-3xl border border-gray-100 bg-white p-6 shadow-sm ${
                  index === PRINCIPLES.length - 1 ? 'sm:col-span-2' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50">
                    <principle.icon className="h-5 w-5 text-[#5b21b6]" />
                  </span>
                  <h3 className="text-base font-semibold text-gray-950">{principle.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-gray-600">{principle.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Image
                  src="/ainos-wordmark.png"
                  alt="AINOS"
                  width={100}
                  height={34}
                  className="h-6 w-auto object-contain sm:h-7"
                />
                <span aria-hidden="true" className="h-4 w-px bg-purple-200" />
                <span className="text-sm text-gray-600">
                  A product by <span className="font-semibold text-[#4c1d95]">Yurekh Solutions Private Limited</span>
                </span>
              </div>

              <h2 className="mt-7 text-balance text-[22px] font-semibold leading-[1.25] tracking-tight text-gray-950 sm:text-[26px]">
                Built for how growing businesses actually operate.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600">
                AINOS is designed, built and supported by the Yurekh Solutions Private Limited team.
              </p>

              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#4c1d95] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3b0f78]"
                >
                  Contact AINOS <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/features"
                  className="inline-flex items-center justify-center rounded-full border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:border-purple-200 hover:bg-purple-50"
                >
                  Explore the platform
                </Link>
              </div>
            </div>
            <figure className="min-w-0 lg:col-span-5">
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[1.75rem] ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
                <Image
                  src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&h=800&fit=crop&q=80"
                  alt="Business analytics and performance metrics dashboard for enterprise operations"
                  fill
                  sizes="(min-width: 1024px) 460px, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-4 text-xs leading-relaxed text-gray-500">
                Professional workspace where the AINOS suite is designed, built and supported.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Yurekh Solutions — the company powering AINOS Private Limited, the agentic business suite. */}
      <section className="border-b border-purple-100/70 bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Brand card first on small screens, right column on desktop */}
            <div className="order-1 min-w-0 lg:order-2 lg:col-span-5">
              <div className="rounded-3xl border border-gray-100 bg-[#fbfaff] p-6 shadow-sm sm:p-8">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 ring-1 ring-slate-800 sm:h-16 sm:w-16">
                    <Image
                      src="/yurekh-logo.webp"
                      alt="Yurekh Solutions logo"
                      width={44}
                      height={44}
                      className="h-10 w-10 object-contain sm:h-11 sm:w-11"
                    />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <p className="text-xl font-semibold tracking-[0.14em] text-gray-900 sm:text-2xl">YUREKH</p>
                    <p className="mt-1 text-[11px] font-medium tracking-[0.34em] text-teal-600 sm:text-xs">SOLUTIONS</p>
                  </div>
                </div>

                <div className="mt-6 border-t border-purple-100 pt-6">
                  <p className="text-sm font-semibold text-gray-950">Yurekh Solutions</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
                    Global business building studio — consulting, technology, brand and go-to-market as one partner.
                  </p>
                </div>

                <p className="mt-5 inline-block rounded-full bg-purple-50 px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100">
                  The company powering AINOS Private Limited
                </p>
              </div>
            </div>

            <div className="order-2 min-w-0 lg:order-1 lg:col-span-7">
              <SectionHeading
                eyebrow="The Yurekh brand"
                title="One partner. Complete execution."
                description="AINOS Private Limited is Agentic Business Suite powered by Yurekh Solutions Private Limited. Where the AINOS suite runs a company's records and operations, Yurekh builds the company itself — strategy, technology, branding, marketing and operations handled end to end."
              />
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600">
                Teams that want one accountable partner from first launch to global scale get Yurekh&rsquo;s consulting and execution, while AINOS keeps the same business running in one connected workspace.
              </p>
              <div className="mt-8">
                <a
                  href="https://yurekh.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#4c1d95] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3b0f78]"
                >
                  Visit yurekh.com <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="From story to screen"
        title="Run one real workflow before you decide."
        description="A 14-day trial gives the team the full app set: raise a GST invoice, add the lead it came from and check the stock position in the same workspace."
        actions={[
          { label: 'Start 14-day trial', href: '/auth/register' },
          { label: 'See plans', href: '/pricing', variant: 'secondary' },
        ]}
      />
    </>
  );
}
