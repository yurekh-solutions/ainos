import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Gift, Info } from 'lucide-react';
import { CARD_PAGES, PROGRAMME_STATUS } from '@/lib/card-content';

/**
 * Shared building blocks for the /card section: the card artwork rendered in
 * CSS (no bitmap, so it stays sharp on every screen), the regulatory spec rows,
 * the note band that keeps the programme status visible, and the cross-link
 * grid that stitches the sub-pages together.
 */

export function CardVisual({ className = '' }: { className?: string }) {
  // Exactly the AINOS ONE card the homepage hero shows: one brand card, one
  // look, whichever page renders it.
  return (
    <div
      className={`relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a1150] via-[#1c0a33] to-[#341463] p-5 text-white shadow-xl shadow-black/40 ring-1 ring-white/20 sm:p-6 ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:radial-gradient(ellipse_85%_85%_at_25%_20%,black,transparent)]" />

      <div className="relative flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-[11px] font-semibold leading-none text-[#4c1d95] sm:h-7 sm:w-7 sm:text-xs"
            aria-hidden="true"
          >
            α
          </span>
          <Image
            src="/ainos-wordmark.png"
            alt="AINOSSUITE"
            width={76}
            height={24}
            className="h-4 w-auto object-contain brightness-0 invert sm:h-[18px]"
          />
        </div>
        <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.18em] text-purple-100 ring-1 ring-white/25 sm:text-[9px]">
          Preview
        </span>
      </div>

      <div className="relative flex items-center gap-2.5">
        <span
          className="h-6 w-8 shrink-0 rounded-[4px] bg-gradient-to-br from-[#f1ecfa] to-[#b3a6cc] ring-1 ring-white/40 sm:h-7 sm:w-9"
          aria-hidden="true"
        />
        <span className="text-[11px] tracking-[0.3em] text-white/45 sm:text-[13px]">•••• ••••</span>
        <span className="text-[11px] tracking-[0.24em] text-white/85 sm:text-[13px]">0000</span>
      </div>

      <div className="relative flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-purple-200/70 sm:text-[10px]">
            Entity card
          </p>
          <p className="mt-1 truncate text-[15px] font-semibold tracking-[0.1em] sm:text-[19px]">AINOS ONE</p>
        </div>
        <span className="shrink-0 text-[8px] font-medium uppercase tracking-[0.16em] text-white/45 sm:text-[9px]">
          Coming soon
        </span>
      </div>
    </div>
  );
}

const GIFT_BATCHES = [
  { name: 'Delivery team', detail: 'Diwali · 12 recipients', status: 'Issued' },
  { name: 'Sales contest', detail: 'Quarter close · 3 recipients', status: 'Issued' },
  { name: 'Client thank-you', detail: 'Renewal · 1 recipient', status: 'Queued' },
] as const;

/**
 * The gifting instrument does not look like a second copy of the expense card,
 * so it gets the issuance panel instead: one batch list, loaded from the same
 * wallet. Sits at the same aspect ratio so the two columns stay level.
 */
export function GiftVisual({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-2xl border border-purple-100 bg-white p-4 shadow-[0_20px_55px_-32px_rgba(76,29,149,0.5)] sm:p-5 ${className}`}
    >
      <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full bg-purple-100/70 blur-2xl" />

      <div className="relative flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#4c1d95] text-white">
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4c1d95] sm:text-[11px]">
            Reward issue
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-purple-50 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6] ring-1 ring-purple-100 sm:text-[9px]">
          Single load
        </span>
      </div>

      <div className="relative space-y-1.5">
        {GIFT_BATCHES.map((batch) => (
          <div
            key={batch.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#fcfbff] px-2.5 py-1.5"
          >
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold text-gray-800 sm:text-[11px]">{batch.name}</p>
              <p className="truncate text-[8px] uppercase tracking-[0.12em] text-gray-400">{batch.detail}</p>
            </div>
            <span
              className={
                batch.status === 'Issued'
                  ? 'shrink-0 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-emerald-600 ring-1 ring-emerald-100'
                  : 'shrink-0 rounded-full bg-purple-50 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-[#5b21b6] ring-1 ring-purple-100'
              }
            >
              {batch.status}
            </span>
          </div>
        ))}
      </div>

      <div className="relative flex items-center justify-between gap-2 border-t border-gray-100 pt-2">
        <span className="text-[8px] font-medium uppercase tracking-[0.14em] text-gray-400">
          Loaded from the company wallet
        </span>
        <span className="shrink-0 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#5b21b6]">
          Logged for review
        </span>
      </div>
    </div>
  );
}

export type SpecRow = { label: string; value: string; note: string };

/** Label/value rows instead of a table, so nothing needs horizontal scrolling on a phone. */
export function SpecRows({ rows }: { rows: readonly SpecRow[] }) {
  return (
    <dl className="divide-y divide-purple-50 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
      {rows.map((row) => (
        <div
          key={row.label}
          className="grid gap-1.5 px-5 py-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:items-baseline sm:gap-6 sm:px-6"
        >
          <dt className="text-sm font-semibold text-gray-950">{row.label}</dt>
          <dd className="min-w-0">
            <p className="break-words text-sm font-semibold text-[#4c1d95]">{row.value}</p>
            <p className="mt-1 text-xs leading-relaxed text-gray-600">{row.note}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProgrammeNote({ compact = false }: { compact?: boolean }) {
  return (
    <section className={compact ? 'py-6' : 'border-y border-purple-100/70 bg-[#fbfaff] py-8'}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-50 ring-1 ring-purple-100">
            <Info className="h-4 w-4 text-[#5b21b6]" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5b21b6]">Programme status</p>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{PROGRAMME_STATUS}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Cross-links to the sibling card pages, excluding the one being read. */
export function CardSectionLinks({ current }: { current: string }) {
  const others = CARD_PAGES.filter((page) => page.href !== current);
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5b21b6]">
        {current === '/card' ? 'Read the section' : 'Continue reading'}
      </p>
      <h2 className="mt-3 text-balance text-[25px] font-semibold leading-[1.24] tracking-tight text-gray-950 sm:text-[30px]">
        {current === '/card' ? `${CARD_PAGES.length} pages, one programme.` : 'The rest of the card section.'}
      </h2>
      <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {others.map((page) => (
          <li key={page.href} className="min-w-0">
            <Link
              href={page.href}
              className="group flex h-full flex-col justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors hover:border-purple-200"
            >
              <span className="min-w-0">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-950 group-hover:text-[#4c1d95]">{page.label}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-purple-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#5b21b6]" />
                </span>
                <span className="mt-1.5 block text-xs leading-relaxed text-gray-500">{page.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
