'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  COUNTRY_PRICING,
  CURRENCY_CHANGE_EVENT,
  CURRENCY_STORAGE_KEY,
  DEFAULT_COUNTRY_CODE,
  flagUrl,
  formatOnePrice,
  getCountryPricing,
  type CountryPricing,
} from '@/lib/pricing-currencies';

// Country + currency selector for the pricing page. The choice persists in
// localStorage and is broadcast on a custom event so every price island on
// the page re-renders in the selected market's currency.
export default function CurrencyPicker() {
  const [code, setCode] = useState(DEFAULT_COUNTRY_CODE);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (stored) setCode(getCountryPricing(stored).code);
    const onStorage = (event: StorageEvent) => {
      if (event.key === CURRENCY_STORAGE_KEY && event.newValue) {
        setCode(getCountryPricing(event.newValue).code);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Close on outside click or Escape; the open state owns the listeners.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const current = getCountryPricing(code);

  const choose = (country: CountryPricing) => {
    setCode(country.code);
    setOpen(false);
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, country.code);
    window.dispatchEvent(new CustomEvent(CURRENCY_CHANGE_EVENT, { detail: country.code }));
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-gray-200 bg-white py-2 pl-3 pr-4 text-sm font-semibold text-gray-800 shadow-sm transition-colors hover:border-purple-200 hover:bg-purple-50"
      >
        <img
          src={flagUrl(current.flag, 40)}
          alt=""
          width={20}
          height={15}
          className="h-3.5 w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-gray-200"
        />
        <span className="truncate">{current.name}</span>
        <span className="hidden text-gray-500 sm:inline">{current.currency}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Choose your country and currency"
          className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl shadow-purple-950/10"
        >
          {COUNTRY_PRICING.map((country) => (
            <button
              key={country.code}
              type="button"
              role="option"
              aria-selected={country.code === current.code}
              onClick={() => choose(country)}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-purple-50 ${
                country.code === current.code ? 'bg-purple-50/60' : ''
              }`}
            >
              <img
                src={flagUrl(country.flag, 20)}
                alt=""
                width={20}
                height={15}
                className="h-3.5 w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-gray-200"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-gray-900">{country.name}</span>
                <span className="block text-xs text-gray-500">
                  {country.currency} · {formatOnePrice(country)}/mo
                </span>
              </span>
              {country.code === current.code && <Check className="h-4 w-4 shrink-0 text-[#4c1d95]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
