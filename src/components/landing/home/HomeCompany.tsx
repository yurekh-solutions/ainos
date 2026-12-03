import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';

/**
 * Company block. Answer engines treat an "about the company" passage on the home
 * page as the entity record, so the legal name, location and founding year are
 * stated as facts instead of implied.
 */
const COMPANY_FACTS: [string, string][] = [
  ['Legal entity', 'AINOS Private Limited'],
  ['Head office', 'Mumbai, Maharashtra, India'],
  ['Working since', '2018'],
  ['Product', 'AINOS — an agentic business suite'],
  ['Also powers', 'Yurekh — technology and marketing work'],
  ['Pricing', 'Published in INR, billed monthly'],
  ['Support', 'info.ainosio@gmail.com'],
];

export default function HomeCompany() {
  return (
    <section id="company" className="scroll-mt-20 border-y border-purple-100/70 bg-[#fbfaff] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100 shadow-sm">
              <Building2 className="h-3.5 w-3.5" /> The company
            </span>
            <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-gray-900 sm:text-[32px]">
              An automation company in Mumbai, not a shelf of separate apps.
            </h2>
            <p className="mt-5 text-pretty text-base leading-relaxed text-gray-600">
              AINOS is built and run by AINOS Private Limited, an Indian company headquartered in
              Mumbai, Maharashtra. The work is automation: designing the records a business depends on, then
              teaching agents to prepare the next step from those records. The apps are simply where that
              automation becomes visible to the team.
            </p>
            <p className="mt-4 text-pretty text-base leading-relaxed text-gray-600">
              The company has worked on business systems since 2018. AINOS carries that experience into one
              workspace — GST-ready invoices, shared stock, payroll settings, approvals and the reports an owner
              reads on a Monday morning — so a growing business does not rebuild its records every time it adds a
              tool. The same company also powers Yurekh, its technology and marketing brand.
            </p>

            <dl className="mt-8 grid gap-x-8 gap-y-4 rounded-2xl bg-white p-6 ring-1 ring-purple-100 shadow-[0_1px_2px_rgba(23,16,33,0.04)] sm:grid-cols-2 sm:p-7">
              {COMPANY_FACTS.map(([label, value]) => (
                <div key={label} className="min-w-0 border-t border-purple-100/80 pt-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">{label}</dt>
                  <dd className="mt-1 text-sm font-medium text-gray-900">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-[#4c1d95] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-900/20 transition-colors hover:bg-[#3b0f78]"
              >
                Talk to the team <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/about" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
                About AINOS <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/careers" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
                Careers <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <figure className="min-w-0 lg:col-span-5">
            <Image
              src="/marketing/company-mumbai.webp"
              alt="Mumbai skyline at dusk under a violet sky, with the sea link visible across the water"
              width={1536}
              height={1024}
              sizes="(min-width: 1024px) 460px, 100vw"
              className="h-auto w-full rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]"
            />
            <figcaption className="mt-4 text-xs leading-relaxed text-gray-500">
              Mumbai, Maharashtra — where the suite is designed, built and supported.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
