import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, Briefcase, Building2, Factory, GraduationCap, HardHat, Laptop, MapPin, Pill,
  Printer, Rocket, Sprout, Store, Truck, UtensilsCrossed, Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Industry index for the home page. Each entry is an icon card linking to the
 * full industry page, so the crawl path from "/" to a niche query is one click
 * deep. Design system: badge pill, split header with product image, icon cards.
 */
const INDUSTRY_LINKS: { slug: string; name: string; note: string }[] = [
  { slug: 'retail-and-ecommerce', name: 'Retail and eCommerce', note: 'Counter billing and online orders on one stock figure' },
  { slug: 'wholesale-distribution', name: 'Wholesale and distribution', note: 'Purchase orders, godowns and outstanding balances' },
  { slug: 'manufacturing', name: 'Manufacturing', note: 'Bills of material, work orders and production records' },
  { slug: 'agencies-and-professional-services', name: 'Agencies and professional services', note: 'Projects, retainers and time records' },
  { slug: 'startups-and-new-businesses', name: 'Startups and new businesses', note: 'One workspace instead of several early subscriptions' },
  { slug: 'logistics-and-field-operations', name: 'Logistics and field operations', note: 'Dispatch, challans and job records' },
  { slug: 'restaurants-and-cafes', name: 'Restaurants and cafés', note: 'Counter billing, daily sales and GST totals' },
  { slug: 'pharmacies-and-medical-stores', name: 'Pharmacies and medical stores', note: 'Stock, GST billing and supplier purchase records' },
  { slug: 'construction-and-contracting', name: 'Construction and contracting', note: 'Material purchases, labour records and running bills' },
  { slug: 'education-and-coaching', name: 'Education and coaching', note: 'Fee collection, attendance and student records' },
  { slug: 'printing-and-packaging', name: 'Printing and packaging', note: 'Job orders, quotations and repeat clients' },
  { slug: 'automobile-service-and-repair', name: 'Automobile service and repair', note: 'Job cards, parts and service history' },
  { slug: 'agri-input-dealers', name: 'Agriculture and agri-input dealers', note: 'Seasonal stock, credit sales and payment reminders' },
  { slug: 'it-and-software-companies', name: 'IT and software companies', note: 'Projects, retainers and recurring invoices' },
];

const INDUSTRY_ICONS: Record<string, LucideIcon> = {
  'retail-and-ecommerce': Store,
  'wholesale-distribution': Truck,
  manufacturing: Factory,
  'agencies-and-professional-services': Briefcase,
  'startups-and-new-businesses': Rocket,
  'logistics-and-field-operations': MapPin,
  'restaurants-and-cafes': UtensilsCrossed,
  'pharmacies-and-medical-stores': Pill,
  'construction-and-contracting': HardHat,
  'education-and-coaching': GraduationCap,
  'printing-and-packaging': Printer,
  'automobile-service-and-repair': Wrench,
  'agri-input-dealers': Sprout,
  'it-and-software-companies': Laptop,
};

export default function HomeIndustries() {
  return (
    <section id="industries" className="relative scroll-mt-20 overflow-hidden py-12 sm:py-14">
      {/* Ambient backdrop, mirrored from the hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(#e9e4f5_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_55%_45%_at_50%_0%,black,transparent)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-indigo-200/30 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split header: copy left, product image right */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100 shadow-sm">
              <Building2 className="h-3.5 w-3.5" /> By business type
            </span>
            <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-gray-900 sm:text-[32px]">
              Fourteen industries, one automation core.
            </h2>
            <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-gray-600">
              Retail counters, warehouses, factories, clinics, cafés, agencies — each business type has its own
              page with the modules that carry its daily work and the steps that stay manual.
            </p>
          </div>

          <figure className="min-w-0 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
              <Image
                src="/art/ainos/home-industries.webp"
                alt="A shop counter, a conveyor line and an office desk photographed side by side, all running on the same AINOS records"
                width={1200}
                height={800}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="h-auto w-full"
              />
            </div>
          </figure>
        </div>

        {/* Industry index — a quiet two-column list instead of another card grid */}
        <div className="mt-10 grid gap-x-12 sm:grid-cols-2">
          {INDUSTRY_LINKS.map((industry) => {
            const IndustryIcon = INDUSTRY_ICONS[industry.slug] ?? Building2;
            return (
              <Link
                key={industry.slug}
                href={`/industries/${industry.slug}`}
                className="group flex min-w-0 items-center gap-4 border-b border-gray-100 py-3.5 transition-colors hover:border-purple-200"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-50 ring-1 ring-purple-100 transition-colors group-hover:bg-purple-100/80">
                  <IndustryIcon className="h-4 w-4 text-[#5b21b6]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-gray-900 transition-colors group-hover:text-[#4c1d95]">
                    {industry.name}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">{industry.note}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-purple-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#5b21b6]" />
              </Link>
            );
          })}
        </div>

        {/* Full-width closing band */}
        <Link
          href="/industries"
          className="group mt-8 flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#3b0f78] via-[#4c1d95] to-[#6d28d9] p-5 text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:-translate-y-0.5 sm:p-6"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold">All industry pages</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-purple-100/90">
              Every type in one index, plus solutions grouped by business size.
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-purple-200 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-semibold">
          <Link href="/solutions" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            Solutions by business size <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/contact" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            Ask about your line of work <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
