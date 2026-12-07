'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Boxes,
  Calculator,
  Factory,
  Headset,
  LayoutGrid,
  Megaphone,
  Receipt,
  Route,
  ScanBarcode,
  ShoppingCart,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { WORKSPACE_OFFERINGS } from '@/lib/workspace-pricing';
import { CURRENCY_CHANGE_EVENT, CURRENCY_STORAGE_KEY, DEFAULT_COUNTRY_CODE } from '@/lib/pricing-currencies';

// One-line marketing description per à-la-carte workspace, mirroring the
// in-app catalog in @/lib/workspace-pricing (the single price source).
const WORKSPACE_TAGLINES: Record<string, string> = {
  crm: 'Leads, deals, contacts and follow-ups in one pipeline.',
  supply: 'Stock, warehouses, vendors and purchase orders under control.',
  people: 'Employees, attendance, payroll and leave management.',
  support: 'Helpdesk tickets and a self-serve knowledge base.',
  workspace: 'Projects, tasks, automations, approvals and shared reports.',
  finance: 'GST invoices, quotes, expenses and payment reminders.',
  billing: 'Daybook, ledgers, GST summaries and Tally export.',
  marketing: 'Email campaigns, SEO, blogs and social content.',
  ecommerce: 'Stores, product sync and order tracking across channels.',
  pos: 'Counter billing, sessions and daily sales reports.',
  manufacturing: 'Production plans, job tracking and quality checks.',
  operations: 'Field service, fleet, maintenance and rentals.',
};

const WORKSPACE_ICONS: Record<string, LucideIcon> = {
  crm: Users,
  supply: Boxes,
  people: UsersRound,
  support: Headset,
  workspace: LayoutGrid,
  finance: Receipt,
  billing: Calculator,
  marketing: Megaphone,
  ecommerce: ShoppingCart,
  pos: ScanBarcode,
  manufacturing: Factory,
  operations: Route,
};

// The à-la-carte workspace menu. Server-renders the India price points (₹),
// then the displayed currency follows the country picked in the selector —
// USD everywhere else — mirroring OnePriceCard.
export default function WorkspacePricingGrid() {
  const [code, setCode] = useState(DEFAULT_COUNTRY_CODE);

  useEffect(() => {
    const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (stored) setCode(stored);
    const onCurrencyChange = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) setCode(detail);
    };
    window.addEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
    return () => window.removeEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
  }, []);

  const isIndia = code === 'IN';

  return (
    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {WORKSPACE_OFFERINGS.map((offering) => {
        const Icon = WORKSPACE_ICONS[offering.key] ?? LayoutGrid;
        const price = isIndia ? offering.monthlyInr : offering.monthlyUsd;
        const shown = isIndia ? `₹${price.toLocaleString('en-IN')}` : `$${price.toLocaleString('en-US')}`;
        return (
          <article key={offering.key} className="flex flex-col rounded-[1.75rem] border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                <Icon className="h-5 w-5 text-[#5b21b6]" />
              </span>
              <div className="text-right">
                <span className="text-2xl font-bold tracking-tight text-gray-950">{shown}</span>
                <span className="block text-xs text-gray-500">per seat / month</span>
              </div>
            </div>
            <h3 className="mt-4 text-[17px] font-semibold tracking-tight text-gray-950">{offering.label}</h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">{WORKSPACE_TAGLINES[offering.key] ?? ''}</p>
            <Link
              href="/auth/register"
              className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-[#5b21b6]"
            >
              Start the 14-day trial <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        );
      })}
    </div>
  );
}
