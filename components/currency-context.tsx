'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { ChevronDown, Globe } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useSettings } from './settings-provider';
import { cn } from '@/lib/utils';
import { convertAmount, resolveCurrency, getExchangeRates, isCurrencyCode, allowedCurrencyPreference,
  manualCurrencies, visitorCurrencyChoiceEnabled, type CurrencyCode } from '@/lib/currency';

export type { CurrencyCode } from '@/lib/currency';

interface CurrencyContextType {
  currentCurrency: CurrencyCode;
  currencySymbol: string;
  currencyLabel: string;
  currencyPreference: CurrencyCode | 'auto';
  setCurrencyPreference: (currency: CurrencyCode | 'auto') => void;
  currencyLoading: boolean;
  currencyChoiceEnabled: boolean;
  availableCurrencies: CurrencyCode[];
  usdTryRate: number;
  trySypRate: number;
  usdSypRate: number;
  convertPrice: (price: number, targetCurrency?: CurrencyCode, sourceCurrency?: string) => number;
  formatPrice: (price: number, maxPrice?: number, targetCurrency?: CurrencyCode, sourceCurrency?: string) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);
const CURRENCY_KEY = 'trt_display_currency_v2';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const { settings, loading: settingsLoading } = useSettings();
  const [preference, setPreference] = useState<CurrencyCode | undefined>();
  const [country, setCountry] = useState<string | null>(null);
  const [countryLoading, setCountryLoading] = useState(true);
  const rates = useMemo(() => getExchangeRates(settings), [settings]);
  const availableCurrencies = useMemo(() => manualCurrencies(settings), [settings]);
  const currencyChoiceEnabled = visitorCurrencyChoiceEnabled(settings);
  const effectivePreference = allowedCurrencyPreference(settings, preference);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY);
      if (isCurrencyCode(saved)) setPreference(saved);
    } catch { /* Currency selection still works when browser storage is blocked. */ }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    fetch(`${base}/currency/visitor`, { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) return;
        const data = await response.json();
        if (active && typeof data.country === 'string' && /^[A-Z]{2}$/.test(data.country)) setCountry(data.country);
      })
      .catch(() => { /* The configured international currency remains available. */ })
      .finally(() => { clearTimeout(timeout); if (active) setCountryLoading(false); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, []);

  const setCurrencyPreference = useCallback((currency: CurrencyCode | 'auto') => {
    if (currency !== 'auto' && !allowedCurrencyPreference(settings, currency)) return;
    setPreference(currency === 'auto' ? undefined : currency);
    try {
      if (currency === 'auto') localStorage.removeItem(CURRENCY_KEY);
      else localStorage.setItem(CURRENCY_KEY, currency);
    } catch { /* Optional persistence. */ }
  }, [settings]);

  const currentCurrency = resolveCurrency(locale, settings, country, preference);
  const currencyLoading = settingsLoading || (!effectivePreference && !['language', 'fixed'].includes(settings.currency_display_mode) && countryLoading);
  const currencySymbol = currentCurrency === 'USD' ? '$' : currentCurrency === 'SYP' ? (locale === 'ar' ? 'ل.س' : 'SYP') : '₺';
  const currencyLabel = currentCurrency === 'USD'
    ? (locale === 'ar' ? 'دولار أمريكي' : locale === 'en' ? 'US Dollar' : 'Amerikan Doları')
    : currentCurrency === 'SYP'
      ? (locale === 'ar' ? 'ليرة سورية' : locale === 'en' ? 'Syrian Pound' : 'Suriye Lirası')
      : (locale === 'ar' ? 'ليرة تركية' : locale === 'en' ? 'Turkish Lira' : 'Türk Lirası');

  const convertPrice = useCallback((price: number, targetCurrency?: CurrencyCode, sourceCurrency?: string) =>
    convertAmount(price, sourceCurrency, targetCurrency || currentCurrency, rates), [currentCurrency, rates]);

  const formatPrice = useCallback((price: number, maxPrice?: number, targetCurrency?: CurrencyCode, sourceCurrency?: string) => {
    if (currencyLoading && !targetCurrency) return '…';
    const target = targetCurrency || currentCurrency;
    const single = (value: number) => {
      const converted = convertAmount(value, sourceCurrency, target, rates);
      if (target === 'USD') return '$' + new Intl.NumberFormat('en-US', {
        minimumFractionDigits: Number.isInteger(converted) ? 0 : 2, maximumFractionDigits: 2,
      }).format(converted);
      if (target === 'SYP') return new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {
        maximumFractionDigits: 0,
      }).format(converted) + (locale === 'ar' ? ' ل.س' : ' SYP');
      return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(converted) + ' ₺';
    };
    return maxPrice && maxPrice > price ? `${single(price)} - ${single(maxPrice)}` : single(price);
  }, [currentCurrency, locale, rates, currencyLoading]);

  return (
    <CurrencyContext.Provider value={{ currentCurrency, currencySymbol, currencyLabel,
      currencyPreference: effectivePreference || 'auto', setCurrencyPreference, currencyLoading, currencyChoiceEnabled, availableCurrencies, ...rates, convertPrice, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within a CurrencyProvider');
  return context;
}

export function CurrencySelector({ className }: { className?: string }) {
  const locale = useLocale();
  const { currencyPreference, setCurrencyPreference, currentCurrency, currencySymbol, currencyLabel, currencyLoading, currencyChoiceEnabled, availableCurrencies } = useCurrency();
  const label = locale === 'ar' ? 'عملة عرض الأسعار' : locale === 'en' ? 'Display currency' : 'Fiyat para birimi';
  const flag = currentCurrency === 'TRY' ? 'tr' : currentCurrency === 'SYP' ? 'sy' : 'us';
  if (!currencyChoiceEnabled) return null;
  return (
    <label title={`${label}: ${currencyLabel}`} dir="ltr"
      className={cn('relative flex h-8 w-[70px] shrink-0 items-center justify-center gap-1 rounded-lg border border-border bg-muted/50 px-1.5 text-xs font-bold focus-within:ring-2 focus-within:ring-primary/30', className)}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="flex items-center gap-1">
        {currencyLoading ? <Globe size={16} className="text-muted-foreground" /> :
          <Image src={`https://flagcdn.com/w40/${flag}.png`} alt="" width={18} height={12} className="h-3 w-[18px] rounded-[2px] object-cover" />}
        <span className="whitespace-nowrap">{currencyLoading ? '…' : currencySymbol}</span>
        <ChevronDown size={10} className="shrink-0 text-muted-foreground" />
      </span>
      <select aria-label={label} value={currencyPreference}
        onChange={event => { if (event.target.value === 'auto' || isCurrencyCode(event.target.value)) setCurrencyPreference(event.target.value); }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        <option value="auto" className="bg-background">{locale === 'ar' ? 'تلقائي' : locale === 'en' ? 'Auto' : 'Otomatik'} ({currencyLoading ? '…' : currentCurrency})</option>
        {availableCurrencies.includes('USD') && <option value="USD" className="bg-background">{locale === 'ar' ? 'دولار $' : 'USD $'}</option>}
        {availableCurrencies.includes('TRY') && <option value="TRY" className="bg-background">{locale === 'ar' ? 'تركي ₺' : 'TRY ₺'}</option>}
        {availableCurrencies.includes('SYP') && <option value="SYP" className="bg-background">{locale === 'ar' ? 'سوري ل.س' : 'SYP'}</option>}
      </select>
    </label>
  );
}
