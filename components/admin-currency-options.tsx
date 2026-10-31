'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { isCurrencyCode, manualCurrencies, type CurrencyCode } from '@/lib/currency';

export interface CountryCurrencyRule { country: string; currency: CurrencyCode }
export const DEFAULT_CURRENCY_OPTIONS = {
  default_product_currency: 'USD', turkey_currency: 'TRY', fixed_display_currency: 'USD',
  currency_selector_enabled: 'true', manual_display_currencies: '["USD","TRY","SYP"]',
};
type Options = typeof DEFAULT_CURRENCY_OPTIONS;

const COUNTRY_CODES = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY ' +
  'HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
  'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SZ TC TD TF TG TH TJ TK TL TM TN TO TT TV TW TZ ' +
  'UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ');

export function AdminCurrencyOptions({ locale, value, mode, rules, onChange, onRulesChange }: {
  locale: string; value: Options; mode: string; rules: CountryCurrencyRule[];
  onChange: (value: Partial<Options>) => void; onRulesChange: (rules: CountryCurrencyRule[]) => void;
}) {
  const text = (ar: string, en: string, tr: string) => locale === 'ar' ? ar : locale === 'en' ? en : tr;
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'region' });
    return COUNTRY_CODES.map(code => ({ code, name: names.of(code) || code }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale]);
  const currencies: CurrencyCode[] = ['USD', 'TRY', 'SYP'];
  const names = { USD: text('دولار أمريكي ($)', 'US Dollar ($)', 'Amerikan Doları ($)'),
    TRY: text('ليرة تركية (₺)', 'Turkish Lira (₺)', 'Türk Lirası (₺)'), SYP: text('ليرة سورية', 'Syrian Pound', 'Suriye Lirası') };
  const inputClass = 'w-full rounded-lg border bg-background p-3 text-xs font-bold';
  const currencyOptions = currencies.map(currency => <option key={currency} value={currency}>{names[currency]}</option>);
  const enabled = value.currency_selector_enabled !== 'false';
  const selected = manualCurrencies(value);

  return <section className="space-y-5 rounded-xl border bg-muted/10 p-4">
    <h4 className="text-sm font-black">{text('تخصيص العملات', 'Currency customization', 'Para birimi özelleştirme')}</h4>
    <div className="grid gap-4 md:grid-cols-2">
      <label className="space-y-2 text-xs font-bold">
        <span className="block">{text('عملة السعر الافتراضية للمنتجات الجديدة', 'Default price currency for new products', 'Yeni ürünler için varsayılan fiyat para birimi')}</span>
        <select className={inputClass} value={value.default_product_currency} onChange={event => onChange({ default_product_currency: event.target.value })}>{currencyOptions}</select>
        <span className="block text-[11px] font-normal text-muted-foreground">{text('تُطبّق تلقائيًا على المنتجات الجديدة. المنتجات الموجودة تحتفظ بعملتها المحفوظة.', 'Applied automatically to new products. Existing products keep their saved currency.', 'Yeni ürünlere otomatik uygulanır. Mevcut ürünler kayıtlı para birimini korur.')}</span>
      </label>
      {mode === 'country' && <label className="space-y-2 text-xs font-bold">
        <span className="block">{text('عملة الزائر داخل تركيا', 'Currency for Turkey', 'Türkiye için para birimi')}</span>
        <select className={inputClass} value={value.turkey_currency} onChange={event => onChange({ turkey_currency: event.target.value })}>{currencyOptions}</select>
      </label>}
      {mode === 'fixed' && <label className="space-y-2 text-xs font-bold">
        <span className="block">{text('عملة العرض الموحّدة', 'Site-wide display currency', 'Sitenin görüntüleme para birimi')}</span>
        <select className={inputClass} value={value.fixed_display_currency} onChange={event => onChange({ fixed_display_currency: event.target.value })}>{currencyOptions}</select>
      </label>}
    </div>

    {mode === 'country' && <div className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h5 className="text-xs font-bold">{text('تخصيص عملة دول إضافية', 'Additional country currencies', 'Diğer ülkelere özel para birimleri')}</h5>
        <button type="button" className="inline-flex items-center gap-1 text-xs font-bold text-primary" disabled={rules.length >= 64}
          onClick={() => onRulesChange([...rules, { country: '', currency: 'USD' }])}>
          <Plus size={14} />{text('إضافة دولة', 'Add country', 'Ülke ekle')}
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground">{text('اختر الدولة وعملة العرض المناسبة لها. لتركيا وسوريا استخدم الحقول المخصصة لهما. باقي الدول تتبع العملة الافتراضية أعلاه.', 'Choose the country and its display currency. Turkey and Syria use their dedicated fields. Other countries follow the default currency above.', 'Ülkeyi ve görüntüleme para birimini seçin. Türkiye ve Suriye için kendi alanlarını kullanın. Diğer ülkeler yukarıdaki varsayılan para birimini kullanır.')}</p>
      {rules.map((rule, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
        <select className={inputClass} value={rule.country} aria-label={text('الدولة', 'Country', 'Ülke')}
          onChange={event => onRulesChange(rules.map((item, row) => row === index ? { ...item, country: event.target.value } : item))}>
          <option value="">{text('اختر الدولة', 'Choose country', 'Ülke seçin')}</option>
          {countries.map(country => <option key={country.code} value={country.code} disabled={rules.some((item, row) => row !== index && item.country === country.code)}>{country.name}</option>)}
        </select>
        <select className={inputClass} value={rule.currency} aria-label={text('عملة الدولة', 'Country currency', 'Ülke para birimi')}
          onChange={event => { const currency = event.target.value; if (isCurrencyCode(currency)) onRulesChange(rules.map((item, row) => row === index ? { ...item, currency } : item)); }}>{currencyOptions}</select>
        <button type="button" className="rounded-lg p-2 text-destructive hover:bg-destructive/10" aria-label={text('حذف تخصيص الدولة', 'Remove country rule', 'Ülke kuralını kaldır')}
          onClick={() => onRulesChange(rules.filter((_, row) => row !== index))}><Trash2 size={16} /></button>
      </div>)}
    </div>}

    <div className="space-y-3 border-t pt-4">
      <label className="flex items-center gap-2 text-xs font-bold">
        <input type="checkbox" checked={enabled} onChange={event => onChange({ currency_selector_enabled: String(event.target.checked) })} className="accent-primary" />
        {text('السماح للزائر بتغيير عملة العرض', 'Allow visitors to change display currency', 'Ziyaretçinin para birimini değiştirmesine izin ver')}
      </label>
      <p className="text-[11px] text-muted-foreground">{text('عند الإيقاف تختفي قائمة العملات ويُطبّق اختيار الإعدادات، حتى لو كان للزائر اختيار محفوظ سابقًا.', 'When disabled, the selector is hidden and the configured rule applies, including for visitors with a previously saved choice.', 'Kapalıyken seçim listesi gizlenir ve önceden kaydedilmiş ziyaretçi seçimi yerine ayarlardaki kural uygulanır.')}</p>
      {enabled && <fieldset className="space-y-2">
        <legend className="mb-2 text-xs font-bold">{text('العملات المتاحة للاختيار اليدوي', 'Currencies available for manual selection', 'Manuel seçimde kullanılabilen para birimleri')}</legend>
        <div className="flex flex-wrap gap-4">{currencies.map(currency => <label key={currency} className="flex items-center gap-2 text-xs">
          <input type="checkbox" className="accent-primary" checked={selected.includes(currency)}
            disabled={selected.length === 1 && selected.includes(currency)} onChange={event => {
              const next = event.target.checked ? [...selected, currency] : selected.filter(code => code !== currency);
              if (next.length) onChange({ manual_display_currencies: JSON.stringify(next) });
            }} />{names[currency]}
        </label>)}</div>
        <p className="text-[11px] text-muted-foreground">{text('اختيار الزائر المسموح له يأخذ الأولوية على القاعدة التلقائية. هذه القائمة لا تغيّر العملات التي تحفظ بها أسعار المنتجات.', 'An allowed visitor choice overrides the automatic rule. This list does not change product source currencies.', 'İzin verilen ziyaretçi seçimi otomatik kuraldan önceliklidir. Bu liste ürün fiyatlarının para birimini değiştirmez.')}</p>
      </fieldset>}
    </div>
  </section>;
}
