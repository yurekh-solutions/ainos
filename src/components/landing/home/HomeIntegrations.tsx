import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, BookOpen, Database, Info } from 'lucide-react';

/**
 * The data path: what can be imported, what the books keep, and what can be
 * exported. Written as facts because this is the passage answer engines quote
 * when someone asks whether AINOS works with Tally, GST or a CA's workflow.
 * Design system: badge pill, split header with product image, three white
 * cards on the tinted band, and a boundary note.
 */
const COLUMNS: { icon: typeof BookOpen; title: string; lines: string[] }[] = [
  {
    icon: ArrowDownToLine,
    title: 'Bringing records in',
    lines: [
      'Customers, products and opening balances from spreadsheets',
      'Tally-format imports for a business moving off desktop accounting',
      'GSTIN lookup to fill in a customer or vendor instead of typing it',
      'Document upload with AI extraction for invoices already on paper',
    ],
  },
  {
    icon: BookOpen,
    title: 'What the books keep',
    lines: [
      'CGST, SGST and IGST split on every invoice, with HSN and SAC codes',
      'Day book, ledger and profit reporting from the same entries',
      'GSTR-1 and GSTR-3B-ready summaries an accountant can work from',
      'Payroll settings for PF, ESI and professional tax',
    ],
  },
  {
    icon: ArrowUpFromLine,
    title: 'What goes back out',
    lines: [
      'Tally and Excel exports for the accounting workflow a CA already runs',
      'GST data prepared for filing, not filed on the government portal',
      'Approval trail showing who released a document and when',
      'Company-scoped data with role-based access per suite and tool',
    ],
  },
];

export default function HomeIntegrations() {
  return (
    <section id="records" className="relative scroll-mt-20 overflow-hidden border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
      {/* Ambient glow on the tinted band */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[560px] -translate-x-1/2 rounded-full bg-purple-200/30 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split header: copy left, product image right */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#4c1d95] ring-1 ring-purple-100 shadow-sm">
              <Database className="h-3.5 w-3.5" /> The data path
            </span>
            <h2 className="mt-5 text-balance text-[26px] font-semibold tracking-tight text-gray-900 sm:text-[32px]">
              Records come in. GST-ready documents go out.
            </h2>
            <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-gray-600">
              An automation platform is only as useful as the records it can read. AINOS takes what a business already
              has — a spreadsheet, a Tally file, a stack of supplier invoices — and keeps it in one place, so the same
              number feeds billing, stock, payroll and the accountant&rsquo;s working papers.
            </p>
          </div>

          <figure className="min-w-0 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
              <Image
                src="/marketing/data-path.png"
                alt="Paper documents beside a tablet showing the same record digitally, illustrating imports entering AINOS and filing-ready documents leaving"
                width={1536}
                height={1024}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="h-auto w-full"
              />
            </div>
          </figure>
        </div>

        {/* Three stages of the data path as a flow: in → kept → out */}
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {COLUMNS.map((column, index) => (
            <div
              key={column.title}
              className="group relative flex min-w-0 flex-col rounded-2xl bg-white p-6 ring-1 ring-purple-100 shadow-[0_1px_2px_rgba(23,16,33,0.04)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_45px_-24px_rgba(76,29,149,0.35)]"
            >
              {index < 2 && (
                <ArrowRight
                  aria-hidden="true"
                  className="absolute -right-[21px] top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-purple-300 md:block"
                />
              )}
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 ring-1 ring-purple-100 transition-colors group-hover:bg-purple-100/80">
                  <column.icon className="h-[18px] w-[18px] text-[#5b21b6]" />
                </span>
                <h3 className="min-w-0 flex-1 text-base font-semibold tracking-tight text-gray-900">{column.title}</h3>
                <span className="shrink-0 text-[11px] font-bold tabular-nums tracking-[0.14em] text-purple-300">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5">
                {column.lines.map((line) => (
                  <li key={line} className="flex items-start gap-2 text-sm leading-relaxed text-gray-600">
                    <span className="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-purple-400" aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Boundary note — honest limits, kept as a quiet card */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-purple-50/60 p-5 ring-1 ring-purple-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5b21b6]" />
          <p className="text-sm leading-relaxed text-gray-600">
            Where the boundary sits: AINOS prepares GST data and exports it. Filing on the government portal stays with
            the business or its Chartered Accountant, and automatic bank reconciliation is not part of the product.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-semibold">
          <Link href="/integrations" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            Integrations and imports <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/coverage" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            GST, payroll and compliance scope <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/security" className="inline-flex items-center gap-1.5 text-[#5b21b6] hover:text-[#4c1d95]">
            Security and access control <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
