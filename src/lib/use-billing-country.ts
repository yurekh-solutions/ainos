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
