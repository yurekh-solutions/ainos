'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Coins, TrendingUp, CreditCard, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { COUNTRY_PRICING, getCountryPricing, flagUrl, CURRENCY_STORAGE_KEY } from '@/lib/pricing-currencies';
import { startPayuCheckout } from '@/lib/payu-redirect';

interface CreditPack {
  credits: number;
  price: number;
  label: string;
  popular?: boolean;
  amountInr?: number;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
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

export default function CreditsPage() {
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [country, setCountry] = useState('IN');
  const [gateways, setGateways] = useState({ razorpay: false, stripe: false, payu: false });
  const countryPricing = getCountryPricing(country);
  // Stripe rails for non-India when connected; otherwise everything rides
  // Razorpay (international cards enabled in the Razorpay dashboard) and the
  // USD catalog price is charged as its rupee equivalent.
  const usesRazorpay = country === 'IN' || !gateways.stripe;

  // Shared key with the marketing pricing page and the billing screen, so the
  // chosen country follows the user across surfaces. India stays on Razorpay;
  // every other market pays by card through Stripe.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && COUNTRY_PRICING.some((c) => c.code === saved)) setCountry(saved);
    } catch { /* private mode */ }
  }, []);

  const changeCountry = (code: string) => {
    setCountry(code);
    try { window.localStorage.setItem(CURRENCY_STORAGE_KEY, code); } catch { /* private mode */ }
  };

  const refresh = useCallback(async () => {
    const creditsRes = await fetch('/api/billing/credits');
    const creditsData = await creditsRes.json();
    setBalance(creditsData.balance || 0);
    setHistory(creditsData.history || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/billing').then((r) => r.json()),
      fetch('/api/billing/credits').then((r) => r.json()),
      fetch('/api/billing/checkout').then((r) => r.json()),
    ])
      .then(([billData, creditsData, packsData]) => {
        if (!active) return;
        setGateways(billData.gateways || { razorpay: false, stripe: false, payu: false });
        setBalance(creditsData.balance || 0);
        setHistory(creditsData.history || []);
        setPacks(Array.isArray(packsData) ? packsData : []);
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Returning from Stripe Checkout: confirm the session so the balance updates
  // immediately; the webhook remains authoritative either way.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    if (params.get('payment') !== 'stripe' || !sessionId) return;
    fetch(`/api/billing/stripe/verify?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then(async (result) => {
        if (result.paid) {
          setNotice({ ok: true, text: `${(result.credits || 0).toLocaleString()} credits added.` });
          await refresh();
        }
        window.history.replaceState({}, '', window.location.pathname);
      })
      .catch(() => { /* silent — the webhook still settles */ });
  }, [refresh]);

  // Returning from PayU: the callback has already settled (or rejected)
  // server-side before PayU bounces the buyer here, so this only refreshes
  // what the buyer sees.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') !== 'payu') return;
    const success = params.get('status') === 'success';
    setNotice(success
      ? { ok: true, text: 'Payment received — your credits have been added.' }
      : { ok: false, text: 'Payment failed or was not completed. Nothing was charged; try again or contact support.' });
    if (success) refresh();
    window.history.replaceState({}, '', window.location.pathname);
  }, [refresh]);

  const handleBuy = async (pack: CreditPack) => {
    setBuying(pack.credits);
    setNotice(null);
    try {
      // Outside India the pack is charged natively in USD by card via Stripe —
      // falling back to Razorpay (INR equivalent) until Stripe keys are added.
      if (country !== 'IN' && gateways.stripe) {
        const res = await fetch('/api/billing/stripe/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'credits', creditPackId: pack.credits, country }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) throw new Error(data.error || 'Could not start checkout');
        window.location.href = data.url;
        return;
      }
      // PayU sits between Stripe and the Razorpay fallback — the card rail
      // that accepts Indian businesses without Stripe's invite wall.
      if (country !== 'IN' && gateways.payu) {
        const started = await startPayuCheckout(
          { kind: 'credits', creditPackId: pack.credits },
          (message) => setNotice({ ok: false, text: message }),
        );
        if (started) return; // navigating to PayU's hosted page
        setBuying(null);
        return;
      }
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creditPackId: pack.credits }),
      });
      const data = await res.json();
      if (!res.ok || !data.orderId) throw new Error(data.error || 'Could not start checkout');
      if (!data.keyId) throw new Error('Payments are not configured yet. Please contact support.');

      const ready = await loadRazorpay();
      if (!ready) throw new Error('The payment window could not load. Check your connection and retry.');

      const Razorpay = (window as unknown as { Razorpay: RazorpayConstructor }).Razorpay;
      const checkout = new Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'AINOS',
        description: `${pack.credits.toLocaleString()} credits`,
        order_id: data.orderId,
        theme: { color: '#4c1d95' },
        handler: async (response: RazorpayResponse) => {
          try {
            const verifyRes = await fetch('/api/billing/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const result = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(result.error || 'Payment could not be confirmed');
            setNotice({
              ok: true,
              text: `${(result.credits || pack.credits).toLocaleString()} credits added.${
                typeof result.balance === 'number' ? ` New balance: ${result.balance.toLocaleString()}.` : ''
              }`,
            });
            await refresh();
          } catch (error) {
            setNotice({ ok: false, text: error instanceof Error ? error.message : 'Payment could not be confirmed' });
          } finally {
            setBuying(null);
          }
        },
        modal: { ondismiss: () => setBuying(null) },
      });
      // Failed payments stay inside the modal (retry or cancel) — surface the
      // reason; ondismiss still resets the button when the window is closed.
      checkout.on('payment.failed', (resp: { error?: { description?: string } }) => {
        setNotice({ ok: false, text: resp?.error?.description || 'Payment failed — you can retry from the payment window.' });
      });
      checkout.open();
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Checkout failed' });
      setBuying(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="h-48 animate-pulse" style={{ background: 'hsl(var(--secondary))', borderRadius: 'var(--radius)' }} />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-2" style={{ color: 'hsl(var(--foreground))' }}>
          Credits &amp; Billing
        </h1>
        <p style={{ color: 'hsl(var(--muted-foreground))' }}>
          Manage your credits and purchase more for tool executions.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6 mb-8"
        style={{ borderColor: 'hsl(var(--primary) / 0.3)' }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{ background: 'hsl(var(--primary) / 0.12)' }}
          >
            <Coins className="w-7 h-7" style={{ color: 'hsl(var(--primary))' }} />
          </div>
          <div>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Available Credits</p>
            <p className="text-3xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
              {balance.toLocaleString()}
            </p>
          </div>
        </div>
      </motion.div>

      {notice && (
        <div
          className="mb-6 flex items-start gap-2 p-3 text-sm"
          style={{
            background: notice.ok ? 'hsl(var(--primary) / 0.08)' : 'hsl(var(--destructive) / 0.08)',
            border: `1px solid ${notice.ok ? 'hsl(var(--primary) / 0.3)' : 'hsl(var(--destructive) / 0.35)'}`,
            borderRadius: 'var(--radius)',
            color: notice.ok ? 'hsl(var(--primary))' : 'hsl(var(--destructive))',
          }}
        >
          {notice.ok ? <CheckCircle2 className="w-4 h-4 mt-0.5" /> : <AlertCircle className="w-4 h-4 mt-0.5" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Billing country</label>
        <div className="inline-flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: 'hsl(var(--primary) / 0.3)' }}>
          <img src={flagUrl(countryPricing.flag, 40)} alt="" className="w-5 h-auto rounded-sm" />
          <select
            value={country}
            onChange={(e) => changeCountry(e.target.value)}
            className="bg-transparent text-sm font-medium outline-none"
            style={{ color: 'hsl(var(--foreground))' }}
            aria-label="Billing country"
          >
            {COUNTRY_PRICING.map((c) => (
              <option key={c.code} value={c.code}>{c.name} · {c.currency}</option>
            ))}
          </select>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-4" style={{ color: 'hsl(var(--foreground))' }}>Purchase Credits</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {packs.map((pack, i) => (
          <motion.div
            key={pack.credits}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card relative p-5"
            style={pack.popular ? { borderColor: 'hsl(var(--primary))' } : undefined}
          >
            {pack.popular && (
              <span
                className="absolute -top-2 right-3 px-2 py-0.5 text-xs rounded-full"
                style={{ background: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
              >
                Popular
              </span>
            )}
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>{pack.label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: 'hsl(var(--foreground))' }}>
              {pack.credits.toLocaleString()} <span className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>credits</span>
            </p>
            <p className="font-semibold mt-2" style={{ color: 'hsl(var(--primary))' }}>${pack.price.toFixed(2)}</p>
            {usesRazorpay && typeof pack.amountInr === 'number' && (
              <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Charged as Rs.{pack.amountInr.toLocaleString('en-IN')}
              </p>
            )}
            {!usesRazorpay && (
              <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Charged in USD by card
              </p>
            )}
            <button
              type="button"
              onClick={() => handleBuy(pack)}
              disabled={buying !== null}
              className="mt-3 w-full py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
              style={{ background: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
            >
              {buying === pack.credits ? 'Opening checkout...' : 'Buy Now'}
            </button>
          </motion.div>
        ))}
      </div>

      <h2 className="text-xl font-semibold mb-4" style={{ color: 'hsl(var(--foreground))' }}>Transaction History</h2>
      {history.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <Clock className="w-10 h-10 mx-auto mb-3" style={{ color: 'hsl(var(--muted-foreground))' }} />
          <p style={{ color: 'hsl(var(--muted-foreground))' }}>No transactions yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((tx) => (
            <div key={tx.id} className="glass-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: tx.type === 'credit' ? 'hsl(var(--primary) / 0.12)' : 'hsl(var(--destructive) / 0.12)' }}
                >
                  {tx.type === 'credit' ? (
                    <TrendingUp className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
                  ) : (
                    <CreditCard className="w-4 h-4" style={{ color: 'hsl(var(--destructive))' }} />
                  )}
                </div>
                <div>
                  <p className="text-sm" style={{ color: 'hsl(var(--foreground))' }}>{tx.description || tx.type}</p>
                  <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold" style={{ color: tx.type === 'credit' ? 'hsl(var(--primary))' : 'hsl(var(--destructive))' }}>
                  {tx.type === 'credit' ? '+' : ''}{tx.amount}
                </p>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>Balance: {tx.balanceAfter}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
