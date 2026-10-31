export type CurrencyCode = 'TRY' | 'USD' | 'SYP';

export interface ExchangeRates {
  usdTryRate: number;
  trySypRate: number;
  usdSypRate: number;
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return value === 'TRY' || value === 'USD' || value === 'SYP';
}

export function defaultProductCurrency(settings: Record<string, unknown>): CurrencyCode {
  return isCurrencyCode(settings.default_product_currency) ? settings.default_product_currency : 'USD';
}

export function countryCurrencyOverrides(value: unknown): Record<string, CurrencyCode> {
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([country, currency]) =>
      /^[A-Z]{2}$/.test(country) && isCurrencyCode(currency))) as Record<string, CurrencyCode>;
  } catch { return {}; }
}

export function manualCurrencies(settings: Record<string, unknown>): CurrencyCode[] {
  const fallback: CurrencyCode[] = ['USD', 'TRY', 'SYP'];
  try {
    const raw = settings.manual_display_currencies;
    const values = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(values)) return fallback;
    const codes = [...new Set(values.filter(isCurrencyCode))];
    return codes.length ? codes : fallback;
  } catch { return fallback; }
}

export function visitorCurrencyChoiceEnabled(settings: Record<string, unknown>): boolean {
  return settings.currency_selector_enabled !== 'false' && settings.currency_selector_enabled !== false;
}

export function allowedCurrencyPreference(settings: Record<string, unknown>, preference: unknown): CurrencyCode | undefined {
  return visitorCurrencyChoiceEnabled(settings) && isCurrencyCode(preference) && manualCurrencies(settings).includes(preference)
    ? preference : undefined;
}

// Existing catalog entries and saved carts used TRY, commonly stored as ₺ or TL.
export function normalizeCurrency(value: unknown): CurrencyCode {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (code === 'USD' || code === '$' || code === 'US$') return 'USD';
  if (code === 'SYP' || code === 'ل.س') return 'SYP';
  return 'TRY';
}

function positiveRate(value: unknown, fallback: number): number {
  const rate = Number(value);
  return Number.isFinite(rate) && rate > 0 ? rate : fallback;
}

export function getExchangeRates(settings: Record<string, unknown>): ExchangeRates {
  const usdTryRate = positiveRate(settings.exchange_rate_usd_try, 38.5);
  const trySypRate = positiveRate(settings.exchange_rate_try_syp,
    positiveRate(settings.exchange_rate_usd_syp, 15000) / usdTryRate);
  const usdSypRate = positiveRate(settings.exchange_rate_usd_syp, usdTryRate * trySypRate);
  return { usdTryRate, trySypRate, usdSypRate };
}

export function displayCurrency(locale: string, arabicDefault: unknown, preference?: unknown): CurrencyCode {
  if (locale === 'en') return 'USD';
  if (locale !== 'ar') return 'TRY';
  return isCurrencyCode(preference) ? preference : isCurrencyCode(arabicDefault) ? arabicDefault : 'SYP';
}

export function resolveCurrency(
  locale: string, settings: Record<string, unknown>, country: string | null, preference?: unknown,
): CurrencyCode {
  const manual = allowedCurrencyPreference(settings, preference);
  if (manual) return manual;
  if (settings.currency_display_mode === 'language') return displayCurrency(locale, settings.arabic_currency);
  if (settings.currency_display_mode === 'fixed') return isCurrencyCode(settings.fixed_display_currency) ? settings.fixed_display_currency : 'USD';
  const countryOverride = country ? countryCurrencyOverrides(settings.currency_country_overrides)[country] : undefined;
  if (countryOverride) return countryOverride;
  if (country === 'TR') return isCurrencyCode(settings.turkey_currency) ? settings.turkey_currency : 'TRY';
  if (country === 'SY') return isCurrencyCode(settings.syria_currency) ? settings.syria_currency : 'USD';
  return isCurrencyCode(settings.international_currency) ? settings.international_currency : 'USD';
}

export function convertAmount(amount: number, source: unknown, target: CurrencyCode, rates: ExchangeRates): number {
  if (!Number.isFinite(Number(amount))) return 0;
  const value = Number(amount);
  const from = normalizeCurrency(source);
  if (from === target) return value;
  if (from === 'USD') return value * (target === 'TRY' ? rates.usdTryRate : rates.usdSypRate);
  if (from === 'TRY') return target === 'USD' ? value / rates.usdTryRate : value * rates.trySypRate;
  return target === 'USD' ? value / rates.usdSypRate : value / rates.trySypRate;
}

export function cartTotalInCurrency(
  items: Array<{ price: number; quantity: number; currency?: string }>, target: CurrencyCode, rates: ExchangeRates,
): number {
  return items.reduce((total, item) => total + convertAmount(item.price, item.currency, target, rates) * item.quantity, 0);
}
