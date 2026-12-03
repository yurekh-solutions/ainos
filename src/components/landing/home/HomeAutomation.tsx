import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Workflow } from 'lucide-react';

/**
 * Positions AINOS as an automation company rather than a catalogue of screens.
 * Design system: violet feature panel with tilted product image, connected
 * working-loop timeline below, and a chip strip for the technical facts. Stacks from 320px up.
 */
const STEPS = [
  {
    step: '01',
    title: 'It prepares',
    body:
      'Agents draft the invoice, the quotation, the payment reminder and the month-end summary from records already in the workspace. A draft is a starting point, not a decision.',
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
    <section id="automation" className="relative scroll-mt-20 overflow-hidden border-b border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
      {/* Ambient glow carried over from the hero */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-purple-200/30 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Violet feature panel — the statement section of the page */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#4c1d95] via-[#5b21b6] to-[#312e81] shadow-[0_40px_90px_-40px_rgba(76,29,149,0.55)]">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-purple-400/25 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-12 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />

          <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
            <div className="min-w-0 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-purple-100 ring-1 ring-white/20">
                <Workflow className="h-3.5 w-3.5" /> Automation, not another login
              </span>
              <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-white sm:text-[32px]">
                The automation is the product. The apps are where it shows up.
              </h2>
              <p className="mt-5 text-pretty text-base leading-relaxed text-purple-100/85">
                Most business tools store what already happened and wait for the next click. AINOS also prepares what
                happens next — the next invoice, the next follow-up, the next reconciliation — from the records your
                team created minutes earlier.
              </p>
              <p className="mt-4 text-pretty text-base leading-relaxed text-purple-100/85">
                That is why the suite is one system instead of thirteen subscriptions. The automation only works if
                every app reads the same customer, product, employee and money records, and that is the design AINOS
                starts from.
              </p>
              <div className="mt-7">
                <Link
                  href="/business-suite"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#4c1d95] shadow-sm transition-colors hover:bg-purple-50"
                >
                  How the suite fits together <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <figure className="min-w-0 lg:col-span-6">
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl ring-1 ring-white/25 shadow-[0_32px_70px_-24px_rgba(0,0,0,0.55)] lg:rotate-1">
                <Image
                  src="/marketing/automation-suite.png"
                  alt="A laptop showing the AINOS dashboard with floating cards for an invoice, a reply and a chart, connected by a violet line"
                  fill
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-4 text-center text-xs leading-relaxed text-purple-200/75 lg:text-left">
                One record set: the invoice, the ledger and the stock movement read the same entry.
              </figcaption>
            </figure>
          </div>
        </div>

        {/* The working loop as a connected timeline */}
        <div className="mt-10 sm:mt-12">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">The working loop</p>
          <div className="relative mt-6 grid gap-8 sm:grid-cols-3">
            <div aria-hidden="true" className="absolute left-5 right-5 top-5 hidden h-px bg-gradient-to-r from-purple-200 via-purple-300 to-purple-200 sm:block" />
            {STEPS.map((item) => (
              <div key={item.step} className="relative min-w-0">
                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xs font-bold text-[#4c1d95] ring-1 ring-purple-200 shadow-sm">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-gray-900">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-gray-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Technical facts as a chip strip */}
        <div className="mt-10">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Under the hood</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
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
