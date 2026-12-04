'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, LayoutGrid } from 'lucide-react';
import {
  CURRENCY_CHANGE_EVENT,
  CURRENCY_STORAGE_KEY,
  DEFAULT_COUNTRY_CODE,
  formatOnePrice,
  getCountryPricing,
} from '@/lib/pricing-currencies';

// The AINOS One plan card. Server-rendered in the default market (INR), then
// the displayed price re-renders in whichever country the visitor picked in
// the currency selector — the plan and everything it includes never change.
export default function OnePriceCard({ trialDays }: { trialDays: number }) {
  const [code, setCode] = useState(DEFAULT_COUNTRY_CODE);

  useEffect(() => {
    const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (stored) setCode(getCountryPricing(stored).code);
    const onCurrencyChange = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) setCode(getCountryPricing(detail).code);
    };
    window.addEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
    return () => window.removeEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
  }, []);

  const current = getCountryPricing(code);

  return (
    <article className="relative flex flex-col rounded-[1.75rem] border-2 border-white/20 ainos-surface p-6 text-white shadow-2xl shadow-purple-950/20 sm:p-8 lg:-mt-4">
      <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#4c1d95] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
        Full suite
      </span>
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
        <LayoutGrid className="h-5 w-5 text-purple-200" />
      </span>
      <span className="mt-5 inline-flex items-center gap-2">
        <Image src="/ainos-alpha.png" alt="" width={24} height={24} className="h-6 w-6 rounded-lg bg-white/90 object-contain p-0.5" />
        <span className="text-sm font-semibold text-purple-200">AINOS One</span>
      </span>
      <h2 className="mt-1 text-[21px] font-semibold tracking-tight">The complete business OS</h2>
      <p className="mt-3 text-sm leading-relaxed text-purple-200/80">
        Every app and AI Studio in one workspace, with one login and one connected set of business records.
      </p>
      <div className="mt-6">
        <span className="text-4xl font-bold tracking-tight">{formatOnePrice(current)}</span>
        <span className="ml-1 text-sm text-purple-200/80">/ month</span>
        <p className="mt-1.5 text-xs text-purple-200/70">
          Shown in {current.currency} for {current.name}.
        </p>
      </div>
      <ul className="mt-6 space-y-2.5 text-sm text-purple-100/90">
        {[
          'All eight business apps',
          'AI Studio and AI assistant tools',
          'One customer, product and invoice record',
          'Role-based team access',
          'Shared reporting across departments',
          `${trialDays}-day trial for new companies`,
        ].map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-400" />
            {item}
          </li>
        ))}
      </ul>
      <Link
        href="/auth/register"
        className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#4c1d95] transition-colors hover:bg-purple-50"
      >
        Start {trialDays}-day trial <ArrowRight className="h-4 w-4" />
      </Link>
    </article>
  );
}
