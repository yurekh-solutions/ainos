import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';

export default function HomeCompany() {
  return (
    <section id="company" className="scroll-mt-20 border-b border-purple-100/70 bg-white py-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Row 1 — content left, city photo right */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100">
              <Building2 className="h-3.5 w-3.5" /> The company
            </span>
            <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-gray-900 sm:text-[32px]">
              An automation company in India, not a shelf of separate apps.
            </h2>
            <p className="mt-5 text-pretty text-base leading-relaxed text-gray-600">
              AINOS Suite most directly refers to an India-based, all-in-one agentic business management
              platform built for global companies, though a few similarly named platforms exist globally.
            </p>
            <p className="mt-4 text-pretty text-base leading-relaxed text-gray-600">
              The suite is built and run by AINOS Private Limited, an Indian company. The work is automation:
              designing the records a business depends on, then teaching agents to prepare the next step from
              those records. The apps are simply where that automation becomes visible to the team.
            </p>
            <p className="mt-4 text-pretty text-base leading-relaxed text-gray-600">
              The company has worked on business systems since 2018. AINOS carries that experience into one
              workspace — invoices, shared stock, payroll settings, approvals and the reports an owner
              reads on a Monday morning — so a growing business does not rebuild its records every time it adds a
              tool. The same company also powers Yurekh, its technology and marketing brand.
            </p>
          </div>

          <figure className="min-w-0 lg:col-span-5">
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
              <Image
                src="/marketing/company-mumbai-2.png"
                alt="The city skyline and the Bandra–Worli Sea Link on a bright morning, where the AINOS suite is designed and built"
                fill
                sizes="(min-width: 1024px) 460px, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-4 text-xs leading-relaxed text-gray-500">
              India — where the suite is designed, built and supported.
            </figcaption>
          </figure>
        </div>

        {/* Row 2 — office photo left, contact actions right */}
        <div className="mt-10 grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="order-1 min-w-0 lg:order-2 lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5b21b6]">
              The team behind the product
            </p>
            <p className="mt-4 text-lg font-semibold leading-snug tracking-tight text-gray-900">
              Designed, built and supported by one team in India.
            </p>
            <p className="mt-4 text-base leading-relaxed text-gray-600">
              The people who answer the support inbox are the same people shipping the product. Product, design and
              engineering decisions happen in the same room, so feedback from your team turns into changes quickly.
            </p>
            <p className="mt-4 text-base leading-relaxed text-gray-600">
              Since 2018 the company has worked on business systems for companies in India and overseas —
              AINOS carries that experience into one connected workspace.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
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

          <figure className="order-2 min-w-0 lg:order-1 lg:col-span-5">
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
              <Image
                src="/marketing/company-office.png"
                alt="The team behind AINOS working together in a bright modern office with laptops and a shared dashboard screen"
                fill
                sizes="(min-width: 1024px) 460px, 100vw"
                className="object-cover"
              />
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
