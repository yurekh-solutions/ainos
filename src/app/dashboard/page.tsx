'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronRight, Lock, X } from 'lucide-react';
import { CARD, CONTAINER, HOVER, PAGE, fadeUp, IconCircle } from '@/components/dashboard/kit';
import { VERTICALS, verticalByKey } from '@/lib/verticals';
import { NAV_GROUPS } from '@/components/layout/navigation';
import { getWorkspaceOffering, workspaceMonthlyForCountry } from '@/lib/workspace-pricing';
import { useCompanyBillingCountry } from '@/lib/use-billing-country';
import { workspaceHref } from '@/lib/workspace-guides';

const PLAN_LABELS: Record<string, string> = {
  starter: 'AINOS Starter',
  growth: 'AINOS Growth',
  enterprise: 'AINOS Enterprise',
  one: 'AINOS One',
  marketing_starter: 'AINOS Marketing Starter',
  marketing_growth: 'AINOS Marketing Growth',
  marketing_pro: 'AINOS Marketing Pro',
};

type PlanWindowInfo = {
  state: 'trial' | 'active' | 'expired' | 'pending' | 'none';
  live: boolean;
  trialEnded: boolean;
  endsAt: string | null;
  daysLeft: number;
};

type PlanInfo = { label: string; credits: number | null; window: PlanWindowInfo | null };

const shortDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : null;

// The row price speaks the buyer's currency: ₹ for India, dollars elsewhere.
const money = (n: number, currency: string) =>
  currency === 'INR' ? `₹${n.toLocaleString('en-IN')}` : `$${n.toLocaleString('en-US')}`;

/** The one line of plan truth shown at the top of the page. */
function planLine(plan: PlanInfo): { title: string; detail: string; tone: 'trial' | 'active' | 'ended' | 'none' } {
  const win = plan.window;
  const ends = shortDate(win?.endsAt ?? null);
  if (win?.state === 'trial') {
    return {
      title: plan.label,
      detail: `${win.daysLeft} ${win.daysLeft === 1 ? 'day' : 'days'} left${ends ? ` · ends ${ends}` : ''}`,
      tone: 'trial',
    };
  }
  if (win?.trialEnded) {
    return { title: plan.label, detail: `${ends ? `${ends} · ` : ''}workspaces are locked`, tone: 'ended' };
  }
  if (win?.state === 'active') {
    return { title: plan.label, detail: ends ? `Active · renews ${ends}` : 'Active', tone: 'active' };
  }
  if (win?.state === 'pending') return { title: plan.label, detail: 'Payment pending — workspaces open once it clears.', tone: 'none' };
  return { title: 'No plan yet', detail: 'Open a workspace below to start.', tone: 'none' };
}

const TONE_CHIP: Record<string, string> = {
  trial: 'bg-violet-50 text-[#5b21b6]',
  active: 'bg-emerald-50 text-emerald-700',
  ended: 'bg-amber-50 text-amber-700',
  none: 'bg-neutral-100 text-neutral-500',
};

/**
 * One row per workspace. The whole row is the link, so there is no "Unlock"
 * word repeated twelve times — the price sits in a single right-hand column
 * and the arrow appears on hover.
 */
function WorkspaceRow({ verticalKey, locked, index }: { verticalKey: string; locked: boolean; index: number }) {
  // The tenant's own market, so the price here matches the invoice it leads to.
  const [country] = useCompanyBillingCountry();
  const vertical = verticalByKey(verticalKey);
  if (!vertical) return null;
  const Icon = vertical.icon;
  const items = NAV_GROUPS.find((g) => g.key === vertical.key)?.items ?? [];
  // Three labels fit beside the price column; single-item groups ("All Modules")
  // name nothing, so those fall back to the tagline.
  const subtitle = items.length > 1
    ? `${items.slice(0, 3).map((i) => i.label).join(' · ')}${items.length > 3 ? ` · ${items.length - 3} more` : ''}`
    : vertical.tagline;
  // Locked rows quote the market price the checkout page will charge.
  const priced = getWorkspaceOffering(vertical.key) ? workspaceMonthlyForCountry(country, vertical.key, 1) : null;
  const href = locked ? `/billing/workspaces/${vertical.key}` : workspaceHref(vertical.key);

  return (
    <motion.div {...fadeUp(0.04 + Math.min(index, 10) * 0.015)}>
      <Link href={href} className={`${CARD} ${HOVER} group flex items-center gap-3.5 px-4 py-3 min-w-0`}>
        <IconCircle icon={Icon} tone={locked ? 'grey' : 'purple'} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-sm font-medium text-neutral-900 truncate group-hover:text-[#5b21b6] transition-colors">
              {vertical.title}
            </h3>
            {locked && <Lock className="w-3 h-3 text-neutral-300 flex-shrink-0" aria-label="Locked" />}
          </div>
          <p className="text-xs text-neutral-500 font-light truncate mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {locked && priced && (
            <span className="text-[13px] tabular-nums text-neutral-500">
              {money(priced.monthly, priced.currency)}
              <span className="text-neutral-400">/mo</span>
            </span>
          )}
          <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-[#5b21b6] transition-colors" />
        </div>
      </Link>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  // Set by middleware when a workspace route was blocked for this member.
  const noAccess = verticalByKey(searchParams.get('no_access'));
  const [toastDismissed, setToastDismissed] = useState(false);
  // Workspaces this member can open; undefined = legacy session, all open.
  const allowed = session?.user?.verticals;

  const [plan, setPlan] = useState<PlanInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/billing').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/billing/credits').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([billing, credits]) => {
        if (cancelled) return;
        const sub = billing?.subscription;
        const label = PLAN_LABELS[sub?.plan] || (sub?.plan ? `AINOS ${String(sub.plan)}` : 'AINOS');
        setPlan({
          label,
          credits: typeof credits?.balance === 'number' ? credits.balance : null,
          window: billing?.plan ?? null,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const open = VERTICALS.filter((v) => !allowed || allowed.includes(v.key));
  const available = VERTICALS.filter((v) => !!allowed && !allowed.includes(v.key));
  const info = plan ? planLine(plan) : null;

  return (
    <div className={PAGE}>
      <div className={CONTAINER}>
        {noAccess && !toastDismissed && (
          <motion.div {...fadeUp(0.02)} className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3">
            <p className="text-sm text-amber-800">
              You don&apos;t have access to {noAccess.title} — ask your company admin to grant this workspace.
            </p>
            <button
              onClick={() => setToastDismissed(true)}
              aria-label="Dismiss"
              className="w-8 h-8 rounded-full flex items-center justify-center text-amber-600 hover:bg-amber-100 flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {/* Page head — the plan lives here once, not in a banner plus a card plus every tile */}
        <motion.header {...fadeUp()} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Workspaces</h1>
            <p className="text-sm text-neutral-500 font-light mt-1">
              {open.length > 0
                ? 'Every app your team works in, one click from here.'
                : 'Nothing is open yet — add a workspace below and it opens straight away.'}
            </p>
          </div>
          <Link
            href="/billing"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white text-[13px] font-medium text-[#5b21b6] shadow-[0_1px_2px_rgba(16,24,40,0.06)] hover:bg-violet-50 transition-colors self-start sm:self-auto"
          >
            Manage plan <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </motion.header>

        {/* Plan strip: name, standing, credits — no gradient, no second CTA.
            It appears once the reading arrives, so it never shows filler copy. */}
        {info && plan && (
          <motion.div {...fadeUp(0.03)} className={`${CARD} flex flex-wrap items-center gap-x-3 gap-y-2 px-4 sm:px-5 py-3`}>
            <span className={`inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-medium ${TONE_CHIP[info.tone]}`}>
              {info.tone === 'trial' ? 'Trial' : info.tone === 'active' ? 'Active' : info.tone === 'ended' ? 'Trial ended' : 'Plan'}
            </span>
            <span className="text-sm font-medium text-neutral-900">{info.title}</span>
            <span className="text-[13px] text-neutral-500 font-light">{info.detail}</span>
            {typeof plan.credits === 'number' && (
              <span className="ml-auto text-[13px] text-neutral-600 tabular-nums">
                {plan.credits.toLocaleString('en-IN')} credits
              </span>
            )}
          </motion.div>
        )}

        {open.length > 0 && (
          <motion.section {...fadeUp(0.06)} aria-label="Open workspaces">
            <h2 className="text-[15px] font-semibold text-neutral-900 mb-2.5">
              Open now <span className="ml-1 text-xs font-normal text-neutral-400 tabular-nums">{open.length}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {open.map((v, i) => <WorkspaceRow key={v.key} verticalKey={v.key} locked={false} index={i} />)}
            </div>
          </motion.section>
        )}

        {available.length > 0 && (
          <motion.section {...fadeUp(0.1)} aria-label="Workspaces you can add">
            <h2 className="text-[15px] font-semibold text-neutral-900 mb-2.5">
              Add a workspace <span className="ml-1 text-xs font-normal text-neutral-400 tabular-nums">{available.length}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {available.map((v, i) => <WorkspaceRow key={v.key} verticalKey={v.key} locked index={i} />)}
            </div>
          </motion.section>
        )}

        {/* One closing line instead of a repeated CTA under every tile */}
        {available.length > 0 && (
          <motion.p {...fadeUp(0.14)} className="text-xs text-neutral-500 font-light">
            Prices are per seat, per month. AINOS One opens every workspace for one price —{' '}
            <Link href="/pricing" className="font-medium text-[#5b21b6] hover:underline">
              compare plans
            </Link>
            .
          </motion.p>
        )}
      </div>
    </div>
  );
}
