'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowLeft, Check, Lock, ShieldCheck, Loader2, Users, RefreshCw, CalendarCheck } from 'lucide-react';
import { verticalByKey } from '@/lib/verticals';
import { NAV_GROUPS } from '@/components/layout/navigation';
import { getWorkspaceOffering, ANNUAL_MONTHS_CHARGED, toolBlurb, workspaceMonthlyForCountry } from '@/lib/workspace-pricing';
import { COUNTRY_PRICING, getCountryPricing, flagUrl } from '@/lib/pricing-currencies';
import { useCompanyBillingCountry } from '@/lib/use-billing-country';
import { startPayuCheckout } from '@/lib/payu-redirect';
import { fadeUp } from '@/components/dashboard/kit';

type Cycle = 'monthly' | 'annual';

interface SubState {
  status: string;
  billingCycle: string;
  currentPeriodEnd: string | null;
  seats: number;
  renewalCancelled?: boolean;
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
type RazorpayInstance = { open: () => void; on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay) return resolve(true);
    const existing = document.querySelector('script[data-razorpay]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpay = 'true';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// India sees its own ₹ price points; every other market stays in USD.
const fmtMoney = (n: number, currency: string) =>
  currency === 'INR' ? `₹${n.toLocaleString('en-IN')}` : `$${n.toLocaleString('en-US')}`;

export default function WorkspacePricingPage() {
  const params = useParams<{ key: string }>();
  const key = params?.key ?? '';
  const router = useRouter();

  const vertical = verticalByKey(key);
  const offering = getWorkspaceOffering(key);
  const items = useMemo(() => NAV_GROUPS.find((g) => g.key === key)?.items ?? [], [key]);

  const [cycle, setCycle] = useState<Cycle>('monthly');
  const [seats, setSeats] = useState(1);
  const [sub, setSub] = useState<SubState | null>(null);
  // Access granted outside a paid row for this workspace: a running trial,
  // AINOS One, or a company grant. It belongs to this one workspace and is
  // never touched by the billing country below.
  const [included, setIncluded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [gateways, setGateways] = useState({ razorpay: false, stripe: false, payu: false });

  // The company's own market, not a country a browser picked on the public
  // site: an Indian tenant bills in India even after browsing the EU prices.
  // Changing it here still updates the other open billing screens immediately.
  const [country, setCountry] = useCompanyBillingCountry();

  const refresh = useCallback(async () => {
    try {
      const [wsRes, billRes] = await Promise.all([
        fetch('/api/billing/workspaces'),
        fetch('/api/billing'),
      ]);
      if (billRes.ok) {
        const billData = await billRes.json();
        if (billData.gateways) setGateways(billData.gateways);
      }
      if (!wsRes.ok) return;
      const data = await wsRes.json();
      const found = (data.workspaces ?? []).find((w: { key: string }) => w.key === key);
      if (found?.subscription) setSub(found.subscription);
      setIncluded(found?.open === true);
    } catch {
      /* ignore — pricing still renderable without live status */
    }
  }, [key]);

  useEffect(() => {
    let active = true;
    refresh().finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [refresh]);

  // Returning from PayU: the callback has already settled (or rejected)
  // server-side before PayU bounces the buyer here, so this only refreshes
  // what the buyer sees.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') !== 'payu') return;
    const success = params.get('status') === 'success';
    setNotice(success
      ? { ok: true, text: 'Payment received — your workspace is unlocking.' }
      : { ok: false, text: 'Payment failed or was not completed. Nothing was charged; try again or contact support.' });
    if (success) refresh();
    window.history.replaceState({}, '', window.location.pathname);
  }, [refresh]);

  if (!vertical || !offering) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-neutral-600 mb-4">We couldn&apos;t find that workspace.</p>
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-bold" style={{ color: '#5b21b6' }}>
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </Link>
      </div>
    );
  }

  const Icon = vertical.icon;
  const safeSeats = Math.min(Math.max(1, Math.floor(seats) || 1), 500);
  const priced = workspaceMonthlyForCountry(country, key, safeSeats);
  const monthlyTotal = priced.monthly;
  const chargeTotal = cycle === 'annual' ? monthlyTotal * ANNUAL_MONTHS_CHARGED : monthlyTotal;
  const countryName = getCountryPricing(country).name;
  const alreadyUnlocked = sub?.status === 'active';

  // One rail per market. Razorpay is the universal fallback: it settles the USD
  // catalog in rupees, so a market whose card rail is not connected yet can still
  // pay instead of hitting a dead end. Picking a country therefore never removes
  // the ability to buy — it only changes the currency.
  const rail: 'razorpay' | 'stripe' | 'payu' | null = country === 'IN'
    ? (gateways.razorpay ? 'razorpay' : null)
    : gateways.stripe
      ? 'stripe'
      : gateways.payu
        ? 'payu'
        : gateways.razorpay
          ? 'razorpay'
          : null;
  const railsReady = rail !== null;

  const handlePay = async () => {
    setBusy(true);
    setNotice(null);
    try {
      // Outside India the identical order is paid by card through Stripe Checkout,
      // falling back to PayU, then to Razorpay in its rupee equivalent.
      if (rail === 'stripe') {
        const res = await fetch('/api/billing/stripe/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'workspaces', country, selections: [{ key, cycle, seats: safeSeats }] }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) throw new Error(data.error || 'Could not start checkout');
        window.location.href = data.url;
        return;
      }
      // PayU sits between Stripe and the Razorpay fallback — the card rail
      // that accepts Indian businesses without Stripe's invite wall.
      if (rail === 'payu') {
        const started = await startPayuCheckout(
          { kind: 'workspaces', selections: [{ key, cycle, seats: safeSeats }] },
          (message) => setNotice({ ok: false, text: message }),
        );
        if (started) return; // navigating to PayU's hosted page
        setBusy(false);
        return;
      }
      const res = await fetch('/api/billing/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, cycle, seats: safeSeats, country }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start checkout');

      // Payments not wired yet → the order auto-activated server-side (dev stub).
      if (data.directlyActivated) {
        setNotice({ ok: true, text: `${vertical.title} is unlocked.` });
        await refresh();
        setTimeout(() => router.push(vertical.landingHref), 600);
        return;
      }
      if (!data.orderId || !data.keyId) throw new Error('Payments are not configured yet. Please contact support.');

      const ready = await loadRazorpay();
      if (!ready) throw new Error('The payment window could not load. Check your connection and retry.');

      const Razorpay = (window as unknown as { Razorpay: RazorpayConstructor }).Razorpay;
      const checkout = new Razorpay({
        key: data.keyId,
        amount: data.chargeAmountMinor ?? data.amountMinor,
        currency: data.chargeCurrency || data.currency || 'INR',
        name: 'AINOS',
        description: `${vertical.title} — ${cycle}`,
        order_id: data.orderId,
        theme: { color: '#4c1d95' },
        handler: async (response: RazorpayResponse) => {
          try {
            const verifyRes = await fetch('/api/billing/workspaces/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const result = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(result.error || 'Payment could not be confirmed');
            setNotice({ ok: true, text: `${vertical.title} is unlocked. Opening your workspace…` });
            await refresh();
            setTimeout(() => router.push(vertical.landingHref), 700);
          } catch (error) {
            setNotice({ ok: false, text: error instanceof Error ? error.message : 'Payment could not be confirmed' });
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      // Failed payments stay inside the modal (retry or cancel) — surface the
      // reason; ondismiss still resets the page when the window is closed.
      checkout.on('payment.failed', (resp: { error?: { description?: string } }) => {
        setNotice({ ok: false, text: resp?.error?.description || 'Payment failed — you can retry from the payment window.' });
      });
      checkout.open();
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Checkout failed' });
      setBusy(false);
    }
  };

  return (
    <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Soft brand glow */}
      <div aria-hidden className="pointer-events-none absolute -top-6 right-0 w-64 h-64 sm:w-80 sm:h-80 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.10), transparent 70%)' }} />

      <Link href="/dashboard" className="relative inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-neutral-800 mb-5">
        <ArrowLeft className="w-4 h-4" /> Back to dashboard
      </Link>

      {/* Hero */}
      <motion.div {...fadeUp(0.02)} className="relative flex items-start gap-3 sm:gap-4 mb-6">
        <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(76,29,149,0.08)' }}>
          <Icon className="w-6 h-6 sm:w-7 sm:h-7" style={{ color: '#4c1d95' }} />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900">{vertical.title}</h1>
          <p className="text-sm text-neutral-500 mt-1">{vertical.tagline}</p>
        </div>
      </motion.div>

      {notice && (
        <motion.div {...fadeUp(0.03)}
          className={`relative mb-5 rounded-xl border px-4 py-3 text-sm ${notice.ok ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {notice.text}
        </motion.div>
      )}

      <div className="relative grid md:grid-cols-5 gap-5 items-start">
        {/* What's inside */}
        <motion.section {...fadeUp(0.06)} className="md:col-span-3 rounded-2xl bg-white border border-neutral-100 p-5 sm:p-6 shadow-[0_4px_20px_-8px_rgb(0_0_0_/_0.08)]">
          <div className="flex items-start justify-between gap-3 mb-1">
            <h2 className="text-base sm:text-lg font-bold text-neutral-900">What&apos;s inside</h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold flex-shrink-0" style={{ background: 'rgba(109,40,217,0.08)', color: '#6d28d9' }}>
              <ShieldCheck className="w-3.5 h-3.5" /> Complete Access
            </span>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 mb-5">Unlocking {vertical.shortTitle} opens every tool below for your whole team.</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {items.map((t) => (
              <li key={t.href} className="flex items-center gap-3 rounded-xl border border-neutral-100 bg-white p-3">
                <span className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(109,40,217,0.10)' }}>
                  <t.icon className="w-[18px] h-[18px]" style={{ color: '#6d28d9' }} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-neutral-900 truncate">{t.label}</p>
                  <p className="text-xs text-neutral-500 truncate">{toolBlurb(t.href, t.label)}</p>
                </div>
                <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(109,40,217,0.12)' }}>
                  <Check className="w-3 h-3" style={{ color: '#6d28d9' }} />
                </span>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* Price / checkout */}
        <motion.aside {...fadeUp(0.1)} className="md:col-span-2 rounded-2xl border border-purple-100 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-12px_rgb(109_40_217_/_0.25)]">
          {alreadyUnlocked ? (
            <>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-green-100">
                  <Check className="w-4 h-4 text-green-600" />
                </span>
                <p className="text-base font-bold text-green-700">Unlocked</p>
              </div>
              <p className="text-xs text-neutral-500 mb-5">
                {sub?.renewalCancelled
                  ? `Cancelled — access stays until ${sub?.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'the period ends'} · will not renew`
                  : `${sub?.billingCycle === 'annual' ? 'Annual' : 'Monthly'} plan${sub?.currentPeriodEnd ? ` · renews ${new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}`}
              </p>
              <Link href={vertical.landingHref}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-bold text-white"
                style={{ background: 'linear-gradient(90deg, #4c1d95, #6d28d9)' }}>
                Open {vertical.shortTitle} <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="text-[11px] text-neutral-400 mt-3 text-center">Manage or cancel anytime from Billing.</p>
            </>
          ) : included ? (
            <>
              {/* Access came from the plan, not from buying this workspace here.
                  Saying "Unlock" over something already open is how a billing
                  screen starts lying about what a company owns. */}
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-green-100">
                  <Check className="w-4 h-4 text-green-600" />
                </span>
                <p className="text-base font-bold text-green-700">Included in your plan</p>
              </div>
              <p className="text-xs text-neutral-500 mb-5">
                {vertical.shortTitle} is already open for your company, so there is nothing to pay
                for it here. Changing the billing country only changes the currency and the card
                rail — it never opens or closes a workspace.
              </p>
              <Link href={vertical.landingHref}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-bold text-white"
                style={{ background: 'linear-gradient(90deg, #4c1d95, #6d28d9)' }}>
                Open {vertical.shortTitle} <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="text-[11px] text-neutral-400 mt-3 text-center">Manage your plan anytime from Billing.</p>
            </>
          ) : !loading && !railsReady ? (
            <>
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(109,40,217,0.10)' }}>
                  <Lock className="w-4 h-4" style={{ color: '#6d28d9' }} />
                </span>
                <div className="min-w-0">
                  <p className="text-base font-bold text-neutral-900">Unlock {vertical.shortTitle}</p>
                  <p className="text-xs text-neutral-500">{countryName}</p>
                </div>
              </div>

              {/* No rail for this market yet. A card form we could not submit
                  would be a lie and a developer note has no place on a sales
                  page: keep the price, explain the state, end on a real action. */}
              <p className="text-3xl font-extrabold tracking-tight text-neutral-900">
                {fmtMoney(monthlyTotal, priced.currency)}
                <span className="text-sm font-medium text-neutral-400"> / seat / month</span>
              </p>
              <p className="text-xs text-neutral-500 mt-1 mb-5">
                {cycle === 'annual'
                  ? `${fmtMoney(chargeTotal, priced.currency)} for 12 months, charged once.`
                  : `Billed monthly · ${safeSeats} seat${safeSeats === 1 ? '' : 's'} · cancel anytime.`}
              </p>

              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
                <p className="text-sm font-semibold text-neutral-900">Card and UPI checkout opens shortly</p>
                <p className="text-xs text-neutral-600 leading-relaxed mt-1">
                  Nothing has been charged. Until our card gateway is connected, our billing team opens
                  {' '}{vertical.shortTitle} for your company directly, usually within one working day.
                </p>
                <ul className="mt-3 space-y-1.5">
                  {['Invoice or bank transfer instead of a card', 'No card details are taken on this page', 'Cancel anytime from Billing'].map((line) => (
                    <li key={line} className="flex items-start gap-2 text-xs text-neutral-600">
                      <Check className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: '#6d28d9' }} />
                      {line}
                    </li>
                  ))}
                </ul>
                <a
                  href={`mailto:connect@ainossuite.com?subject=${encodeURIComponent(`Activate ${vertical.title} — ${countryName}`)}&body=${encodeURIComponent(`Please activate ${vertical.title} for my company.\n\nBilling: ${cycle}, ${safeSeats} seat(s), ${countryName}.\nAmount: ${fmtMoney(chargeTotal, priced.currency)} per ${cycle === 'annual' ? 'year' : 'month'}.`)}`}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(90deg, #4c1d95, #6d28d9)' }}
                >
                  Request activation <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {/* Local machines have no gateway either; the checkout API keeps its
                  free stub there only, so the shortcut stays off the live site. */}
              {process.env.NODE_ENV !== 'production' && (
                <button type="button" onClick={handlePay} disabled={busy || loading}
                  className="mt-3 w-full text-xs font-semibold text-neutral-500 hover:text-neutral-800 disabled:opacity-60">
                  {busy ? 'Activating…' : 'Local testing: activate on this machine'}
                </button>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 mb-5">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(109,40,217,0.10)' }}>
                  <Lock className="w-4 h-4" style={{ color: '#6d28d9' }} />
                </span>
                <p className="text-base font-bold text-neutral-900">Unlock {vertical.shortTitle}</p>
              </div>

              {/* Cycle toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 mb-5">
                {(['monthly', 'annual'] as Cycle[]).map((c) => {
                  const on = cycle === c;
                  return (
                    <button key={c} type="button" onClick={() => setCycle(c)}
                      className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition ${on ? 'text-white shadow' : 'text-neutral-500 hover:text-neutral-700'}`}
                      style={on ? { background: 'linear-gradient(90deg, #4c1d95, #6d28d9)' } : undefined}>
                      {c}
                      {c === 'annual' && <span className={`block text-[10px] font-medium ${on ? 'text-purple-100' : 'text-green-600'}`}>Save 2 months</span>}
                    </button>
                  );
                })}
              </div>

              {/* Billing country — picks the payment rail: India pays Razorpay,
                  everyone else pays by card through Stripe. */}
              <label className="block text-xs font-medium text-neutral-600 mb-2">Billing country</label>
              <div className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2 mb-5">
                <img src={flagUrl(getCountryPricing(country).flag, 40)} alt="" className="w-5 h-auto rounded-sm" />
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="bg-transparent text-sm font-medium outline-none text-neutral-900"
                  aria-label="Billing country"
                >
                  {COUNTRY_PRICING.map((c) => (
                    <option key={c.code} value={c.code}>{c.name} · {c.currency}</option>
                  ))}
                </select>
              </div>

              {/* Seats */}
              <label className="block text-xs font-medium text-neutral-600 mb-2">Team seats</label>
              <div className="flex items-center gap-2 mb-5">
                <button type="button" onClick={() => setSeats((s) => Math.max(1, s - 1))}
                  className="w-9 h-9 rounded-lg border border-neutral-200 text-neutral-600 font-bold hover:bg-neutral-50">−</button>
                <input
                  type="number" min={1} max={500} value={safeSeats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-16 h-9 text-center rounded-lg border border-neutral-200 text-sm font-semibold text-neutral-900"
                />
                <button type="button" onClick={() => setSeats((s) => Math.min(500, s + 1))}
                  className="w-9 h-9 rounded-lg border border-neutral-200 text-neutral-600 font-bold hover:bg-neutral-50">+</button>
                <span className="ml-1 inline-flex items-center gap-1 text-xs text-neutral-500">
                  <Users className="w-3.5 h-3.5" />{safeSeats > 1 ? 'users' : 'user'}
                </span>
              </div>

              {/* Order summary — exactly the figures the gateway will charge. */}
              <div className="border-t border-neutral-100 pt-4 mb-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-3xl font-extrabold tracking-tight text-neutral-900">{fmtMoney(monthlyTotal, priced.currency)}</p>
                  <span className="text-xs font-medium text-neutral-400">/ seat / month</span>
                </div>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-neutral-500">{vertical.shortTitle} × {safeSeats} seat{safeSeats === 1 ? '' : 's'}</dt>
                    <dd className="tabular-nums text-neutral-700">{fmtMoney(monthlyTotal, priced.currency)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-neutral-500">Billing</dt>
                    <dd className="text-neutral-700">{cycle === 'annual' ? 'Annual · 10 months charged' : 'Monthly'}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-neutral-100 pt-2 mt-2">
                    <dt className="font-semibold text-neutral-900">Due today</dt>
                    <dd className="font-semibold tabular-nums text-neutral-900">{fmtMoney(chargeTotal, priced.currency)}</dd>
                  </div>
                </dl>
                <p className="text-[11px] text-neutral-400 mt-2">Taxes, where applicable, are shown at payment.</p>
              </div>

              {/* What the buyer will find inside the gateway window for the rail in use. */}
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                {(rail === 'stripe'
                  ? ['Visa', 'Mastercard', 'Amex']
                  : ['Visa', 'Mastercard', 'RuPay', 'UPI', 'Netbanking']
                ).map((method) => (
                  <span key={method} className="rounded-md border border-neutral-200 px-2 py-1 text-[10px] font-semibold tracking-wide text-neutral-500">
                    {method}
                  </span>
                ))}
                <span className="text-[10px] text-neutral-400">
                  via {rail === 'razorpay' ? 'Razorpay' : rail === 'stripe' ? 'Stripe' : 'PayU'}
                </span>
              </div>

              <button type="button" onClick={handlePay} disabled={busy || loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white disabled:opacity-60"
                style={{ background: 'linear-gradient(90deg, #4c1d95, #6d28d9)' }}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                {busy ? 'Opening secure checkout…' : `Pay ${fmtMoney(chargeTotal, priced.currency)} securely`}
                {!busy && <ArrowRight className="w-4 h-4" />}
              </button>

              {/* Trust row */}
              <div className="flex items-center justify-between gap-1 mt-4 text-[11px] text-neutral-500">
                <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" />Secure</span>
                <span className="h-4 w-px bg-neutral-200" />
                <span className="inline-flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" />Recurring</span>
                <span className="h-4 w-px bg-neutral-200" />
                <span className="inline-flex items-center gap-1"><CalendarCheck className="w-3.5 h-3.5" />Cancel anytime</span>
              </div>
            </>
          )}
        </motion.aside>
      </div>
    </div>
  );
}
