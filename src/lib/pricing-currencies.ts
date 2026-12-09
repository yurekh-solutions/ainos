// Regional pricing for AINOS One. Each market carries its own currency and a
// locally sensible monthly price point — the same premium plan, priced per
// country instead of a raw FX conversion of the INR base.
export type CountryPricing = {
  code: string; // ISO 3166-1 alpha-2
  flag: string; // lowercase code used by flagcdn.com
  name: string;
  currency: string; // ISO 4217
  symbol: string;
  locale: string;
  price: number; // AINOS One, per month, in this currency
};

export const COUNTRY_PRICING: CountryPricing[] = [
  { code: 'IN', flag: 'in', name: 'India', currency: 'INR', symbol: '₹', locale: 'en-IN', price: 3999 },
  { code: 'US', flag: 'us', name: 'United States', currency: 'USD', symbol: '$', locale: 'en-US', price: 49 },
  { code: 'GB', flag: 'gb', name: 'United Kingdom', currency: 'GBP', symbol: '£', locale: 'en-GB', price: 39 },
  { code: 'EU', flag: 'eu', name: 'European Union', currency: 'EUR', symbol: '€', locale: 'en-IE', price: 45 },
  { code: 'AE', flag: 'ae', name: 'United Arab Emirates', currency: 'AED', symbol: 'AED ', locale: 'en-AE', price: 179 },
  { code: 'SG', flag: 'sg', name: 'Singapore', currency: 'SGD', symbol: 'S$', locale: 'en-SG', price: 65 },
  { code: 'AU', flag: 'au', name: 'Australia', currency: 'AUD', symbol: 'A$', locale: 'en-AU', price: 75 },
  { code: 'CA', flag: 'ca', name: 'Canada', currency: 'CAD', symbol: 'C$', locale: 'en-CA', price: 69 },
];

export const DEFAULT_COUNTRY_CODE = 'IN';
export const CURRENCY_STORAGE_KEY = 'ainos-pricing-country';
export const CURRENCY_CHANGE_EVENT = 'ainos:currency-change';

export function getCountryPricing(code: string | null | undefined): CountryPricing {
  return COUNTRY_PRICING.find((country) => country.code === code) ?? COUNTRY_PRICING[0];
}

/** Match a stored country name or ISO code against the pricing markets. */
export function countryCodeFor(value: string | null | undefined): string | null {
  if (!value) return null;
  const needle = value.trim().toLowerCase();
  if (!needle) return null;
  const hit = COUNTRY_PRICING.find(
    (country) => country.code.toLowerCase() === needle || country.name.toLowerCase() === needle,
  );
  return hit ? hit.code : null;
}

/**
 * The billing market for a company, read from its own profile.
 *
 * Country beats currency because the profile stores a name ("India"), and
 * a company with no profile data bills as India — the default market — rather
 * than inheriting whatever country a browser last picked on the public site.
 */
export function billingCountryForCompany(
  company: { country?: string | null; currency?: string | null } | null | undefined,
): string {
  if (!company) return DEFAULT_COUNTRY_CODE;
  const byCountry = countryCodeFor(company.country);
  if (byCountry) return byCountry;
  const byCurrency = company.currency
    ? COUNTRY_PRICING.find((c) => c.currency === company.currency)
    : undefined;
  return byCurrency ? byCurrency.code : DEFAULT_COUNTRY_CODE;
}

// "₹3,999" / "$49" / "AED 179" — no decimals on a marketing price point.
export function formatOnePrice(country: CountryPricing): string {
  return `${country.symbol}${country.price.toLocaleString(country.locale)}`;
}

export function flagUrl(flag: string, width: 20 | 40 = 40): string {
  return `https://flagcdn.com/w${width}/${flag}.png`;
}
