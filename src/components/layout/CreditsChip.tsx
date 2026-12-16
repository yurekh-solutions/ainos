'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Coins } from 'lucide-react';
import { CREDITS_CHANGED_EVENT, type CreditsChangedDetail } from '@/lib/credit-events';

// Live wallet pill in the top bar. Shows the company's credit balance on every
// dashboard page and drops the number the moment a tool spends credits.
export function CreditsChip() {
  const pathname = usePathname();
  const [balance, setBalance] = useState<number | null>(null);
  const [spent, setSpent] = useState<number | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/billing/credits?balanceOnly=1', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.balance === 'number') setBalance(data.balance);
    } catch { /* keep the last known balance */ }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const onCreditsChanged = (event: Event) => {
      const detail = (event as CustomEvent<CreditsChangedDetail>).detail || {};
      if (typeof detail.balance === 'number') setBalance(detail.balance);
      else refresh();
      if (typeof detail.spent === 'number' && detail.spent > 0) {
        setSpent(detail.spent);
        if (flashTimer.current) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setSpent(null), 5000);
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener(CREDITS_CHANGED_EVENT, onCreditsChanged);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    // Other tools charge the wallet server-side without dispatching the event;
    // a slow poll keeps the pill honest for them too.
    const poll = setInterval(refresh, 30_000);
    return () => {
      window.removeEventListener(CREDITS_CHANGED_EVENT, onCreditsChanged);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(poll);
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, [refresh]);

  if (balance === null) return null;

  return (
    <Link
      href="/billing/credits"
      title="Credit balance — view history and top up"
      aria-label={`${balance.toLocaleString('en-IN')} credits remaining`}
      className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full bg-[#f5f6f8] hover:bg-purple-50 border border-neutral-200/70 hover:border-purple-200 transition-colors text-neutral-800"
    >
      <Coins className="w-4 h-4 text-[#5b21b6] flex-shrink-0" />
      <span className="text-sm font-semibold tabular-nums leading-none">{balance.toLocaleString('en-IN')}</span>
      <span className="hidden sm:inline text-xs font-medium text-neutral-500 leading-none">credits</span>
      {spent !== null && (
        <span className="text-[11px] font-bold text-rose-600 tabular-nums leading-none">−{spent}</span>
      )}
    </Link>
  );
}
