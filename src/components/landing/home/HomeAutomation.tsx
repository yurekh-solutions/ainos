import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Workflow } from 'lucide-react';

/**
 * Positions AINOS as an automation company rather than a catalogue of screens.
 * Design system: pill badge, split header with product image, step cards with
 * hover lift, and a chip strip for the technical facts. Stacks from 320px up.
 */
const STEPS = [
  {
    step: '01',
    title: 'It prepares',
    body:
      'Agents draft the invoice, the quotation, the payment reminder and the GSTR-ready summary from records already in the workspace. A draft is a starting point, not a decision.',
  },
  {
    step: '02',
    title: 'It connects',
    body:
      'A customer, a product, an employee and an invoice are single records. CRM, stock, payroll and the books read the same value, so nothing is retyped between departments.',
  },
  {
    step: '03',
    title: 'A person approves',
    body:
      'Every agent action ends at a person with the right access. What leaves the business is approved, and the record keeps who released it and when.',
  },
];

const UNDER_THE_HOOD = [
  'Browser-first workspace, no install on each desk',
  'Managed database with company-scoped records',
  'AI called per action, tracked and reviewable',
  'Role-based access per suite, per tool',
];

export default function HomeAutomation() {
  return (
    <section id="automation" className="relative scroll-mt-20 overflow-hidden border-b border-purple-100/70 bg-[#fbfaff] py-14 sm:py-20">
      {/* Ambient glow carried over from the hero */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-purple-200/30 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Lead statement beside the product image */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100 shadow-sm">
              <Workflow className="h-3.5 w-3.5" /> Automation, not another login
            </span>
            <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-gray-900 sm:text-[32px]">
              The automation is the product. The apps are where it shows up.
            </h2>
            <p className="mt-5 text-pretty text-base leading-relaxed text-gray-600">
              Most business tools store what already happened and wait for the next click. AINOS also prepares what
              happens next — the next invoice, the next follow-up, the next reconciliation — from the records your
              team created minutes earlier.
            </p>
            <p className="mt-4 text-pretty text-base leading-relaxed text-gray-600">
              That is why the suite is one system instead of thirteen subscriptions. The automation only works if
              every app reads the same customer, product, employee and money records, and that is the design AINOS
              starts from.
            </p>
          </div>

          <figure className="min-w-0 lg:col-span-6">
            <div className="overflow-hidden rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
              <Image
                src="/marketing/automation-flow.webp"
                alt="Translucent violet panels joined by flowing light paths, illustrating one record moving through connected AINOS apps"
                width={1536}
                height={1024}
                sizes="(min-width: 1024px) 560px, 100vw"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="mt-4 text-xs leading-relaxed text-gray-500">
              One record set: the invoice, the ledger, the stock movement and the GST summary read the same entry.
            </figcaption>
            <Link
              href="/business-suite"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] hover:text-[#4c1d95]"
            >
              How the suite fits together <ArrowRight className="h-4 w-4" />
            </Link>
          </figure>
        </div>

        {/* The three-step loop as hover cards */}
        <div className="mt-14 sm:mt-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">The working loop</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-white p-6 ring-1 ring-purple-100 transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_45px_-24px_rgba(76,29,149,0.35)]"
              >
                <span className="inline-flex h-9 items-center rounded-full bg-purple-50 px-3.5 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-gray-900">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-gray-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Technical facts as a chip strip */}
        <div className="mt-12 sm:mt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Under the hood</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {UNDER_THE_HOOD.map((line) => (
              <span
                key={line}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-gray-600 ring-1 ring-purple-100"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-purple-400" aria-hidden />
                {line}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
