import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, BookOpen, Boxes, ClipboardList, Contact2, Factory, Headphones,
  Layers, LayoutGrid, Megaphone, ShoppingBag, Store, Users, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { SEO_SUITES } from '@/lib/seo-catalog';

/**
 * Category listing in the shape buyers expect from a suite vendor: every app as
 * an app-launcher card with a gradient tile, tool chips and its own page link.
 * Design system: badge pill, split header with product image, ambient glow.
 */
const TOOL_COUNT = SEO_SUITES.reduce((total, suite) => total + suite.tools.length, 0);

const SUITE_ICONS: Partial<Record<string, LucideIcon>> = {
  finance: Wallet,
  accounting: BookOpen,
  crm: Contact2,
  marketing: Megaphone,
  'supply-chain': Boxes,
  manufacturing: Factory,
  people: Users,
  support: Headphones,
  workspace: LayoutGrid,
  ecommerce: ShoppingBag,
  'point-of-sale': Store,
  operations: ClipboardList,
  // 'ai-studio' ships without a tile icon on purpose — the suite name carries the card
};

export default function HomeCatalogue() {
  return (
    <section id="suite" className="relative scroll-mt-20 overflow-hidden py-12 sm:py-14">
      {/* Ambient backdrop — the hero's dot grid and glow carried into the page */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(#e9e4f5_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_55%_45%_at_50%_0%,black,transparent)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-28 right-0 h-80 w-80 rounded-full bg-purple-200/40 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split header: copy left, product image right */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100 shadow-sm">
              <Layers className="h-3.5 w-3.5" /> The suite
            </span>
            <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-gray-900 sm:text-[32px]">
              Automation for every department, one login.
            </h2>
            <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-gray-600">
              The suite is organised the way a business is: money, customers, stock, people, marketing, service,
              projects, trade and AI. Every module runs its own automation on the same records — open one app or
              all thirteen, and a deal closed in CRM reaches billing, stock and payroll without a retype.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-purple-50 px-4 py-1.5 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
                {SEO_SUITES.length} suites
              </span>
              <span className="inline-flex items-center rounded-full bg-purple-50 px-4 py-1.5 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
                {TOOL_COUNT} tools
              </span>
              <span className="inline-flex items-center rounded-full bg-white px-4 py-1.5 text-xs font-medium text-gray-500 ring-1 ring-purple-100">
                One shared set of records
              </span>
              <span className="inline-flex items-center rounded-full bg-white px-4 py-1.5 text-xs font-medium text-gray-500 ring-1 ring-purple-100">
                Built for the global market
              </span>
            </div>
          </div>

          <figure className="min-w-0 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
              <Image
                src="/marketing/suite-grid.png"
                alt="Minimal workspace photographed from above, with a laptop showing an AINOS business dashboard beside a phone and a notebook"
                width={1536}
                height={1024}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="h-auto w-full"
              />
            </div>
          </figure>
        </div>

        {/* Suite launcher cards — two featured suites open the bento, the rest sit three across */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6">
          {SEO_SUITES.map((suite, index) => {
            const SuiteIcon = SUITE_ICONS[suite.slug];
            return (
              <Link
                key={suite.slug}
                href={`/features/${suite.slug}`}
                className={`group flex min-w-0 flex-col rounded-2xl bg-white ring-1 ring-gray-100 transition duration-200 hover:-translate-y-1 hover:ring-purple-200 hover:shadow-[0_20px_45px_-24px_rgba(76,29,149,0.35)] ${
                  index < 2 ? 'p-7 sm:col-span-2 lg:col-span-3' : 'p-6 lg:col-span-2'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  {SuiteIcon && (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4c1d95] to-[#7c3aed] text-white shadow-md shadow-purple-900/15 transition-transform duration-200 group-hover:scale-105">
                      <SuiteIcon className="h-5 w-5" />
                    </span>
                  )}
                  <h3 className="min-w-0 flex-1 text-base font-semibold tracking-tight text-gray-900 transition-colors group-hover:text-[#4c1d95]">
                    {suite.name}
                  </h3>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums tracking-[0.14em] text-gray-300">
                    {String(suite.tools.length).padStart(2, '0')}
                  </span>
                </div>
                <p className="mt-3.5 text-sm leading-relaxed text-gray-600">{suite.headline}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {suite.tools.slice(0, 3).map((tool, index) => (
                    <span
                      key={`${suite.slug}-${index}`}
                      className="rounded-full bg-purple-50/70 px-2.5 py-1 text-[11px] font-medium text-purple-900/70 ring-1 ring-purple-100"
                    >
                      {tool.name}
                    </span>
                  ))}
                  {suite.tools.length > 3 && (
                    <span className="rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-400 ring-1 ring-gray-100">
                      +{suite.tools.length - 3}
                    </span>
                  )}
                </div>
                <span className="mt-5 flex items-center gap-1.5 border-t border-gray-100 pt-4 text-xs font-semibold text-[#5b21b6]">
                  Open the suite <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}

          {/* Closing CTA card keeps the grid even */}
          <Link
            href="/features"
            className="group flex min-w-0 flex-col justify-between rounded-2xl bg-gradient-to-br from-[#3b0f78] via-[#4c1d95] to-[#6d28d9] p-6 text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:-translate-y-1 lg:col-span-2"
          >
            <div>
              <h3 className="text-base font-semibold tracking-tight">Browse every tool</h3>
              <p className="mt-2 text-sm leading-relaxed text-purple-100/90">
                All {TOOL_COUNT} tools across {SEO_SUITES.length} suites, each with its own page and its limits stated.
              </p>
            </div>
            <span className="mt-5 flex items-center gap-1.5 border-t border-white/15 pt-4 text-xs font-semibold text-purple-100">
              Open the catalogue <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-semibold">
          <Link href="/compare" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            Compare with separate tools <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/integrations" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            Integrations and imports <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
