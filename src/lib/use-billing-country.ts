'use client';

import { useEffect, useState } from 'react';
import {
  COUNTRY_PRICING,
  CURRENCY_CHANGE_EVENT,
  CURRENCY_STORAGE_KEY,
  DEFAULT_COUNTRY_CODE,
} from '@/lib/pricing-currencies';

/**
 * The billing country every pricing surface shares. Kept in one hook so the
 * dashboard, the marketing pricing grid and the checkout page can never
 * disagree: the selector writes the storage key and broadcasts the change
 * event, and each consumer re-reads it here.
 *
 * Server render and first client paint use the default (India) and the stored
 * country is applied after mount, which keeps hydration deterministic.
 */
export function useBillingCountry(): string {
  const [country, setCountry] = useState(DEFAULT_COUNTRY_CODE);

  useEffect(() => {
    const store = () => {
      try { return window.localStorage.getItem(CURRENCY_STORAGE_KEY); } catch { return null; }
    };
    const known = (code: string | null | undefined): code is string =>
      !!code && COUNTRY_PRICING.some((c) => c.code === code);

    const stored = store();
    if (known(stored)) setCountry(stored);

    const onCurrencyChange = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (known(detail)) setCountry(detail);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === CURRENCY_STORAGE_KEY && known(event.newValue)) setCountry(event.newValue);
    };

    window.addEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return country;
}

// One request per page load, shared by every in-app consumer.
let companyCountryRequest: Promise<string> | null = null;

function fetchCompanyCountry(): Promise<string> {
  companyCountryRequest ??= fetch('/api/billing', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => (typeof data?.billingCountry === 'string' ? data.billingCountry : DEFAULT_COUNTRY_CODE))
    .catch(() => DEFAULT_COUNTRY_CODE);
  return companyCountryRequest;
}

/**
 * The billing country INSIDE the product, which is the company's own market
 * from the server — not the country a browser last picked on the public
 * pricing page. A visitor browsing from Dubai must not turn an Indian
 * company's invoice into dollars.
 *
 * A country changed in the app still applies immediately across the open
 * screens through the same change event, so the selector stays live.
 */
export function useCompanyBillingCountry(): [string, (code: string) => void] {
  const [country, setCountry] = useState(DEFAULT_COUNTRY_CODE);

  useEffect(() => {
    let alive = true;
    fetchCompanyCountry().then((code) => { if (alive) setCountry(code); });

    const onCurrencyChange = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail && COUNTRY_PRICING.some((c) => c.code === detail)) setCountry(detail);
    };
    window.addEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
    return () => {
      alive = false;
      window.removeEventListener(CURRENCY_CHANGE_EVENT, onCurrencyChange);
    };
  }, []);

  const choose = (code: string) => {
    setCountry(code);
    window.dispatchEvent(new CustomEvent<string>(CURRENCY_CHANGE_EVENT, { detail: code }));
  };

  return [country, choose];
}

