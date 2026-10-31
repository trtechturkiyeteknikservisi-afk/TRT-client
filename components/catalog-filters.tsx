'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Search, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { normalizeFilterValue, type CatalogOption } from '@/lib/catalog-filters';

const INITIAL_OPTION_LIMIT = 6;
const OPTION_PAGE_SIZE = 12;

const BEAM_CLASSES = {
  part: 'filter-title-beam-part',
  brand: 'filter-title-beam-brand',
  model: 'filter-title-beam-model',
} as const;

const copy = {
  ar: {
    title: 'القطعة وموديل الجهاز', hint: 'اختر نوع القطعة والماركة ثم الموديل.',
    part: 'نوع القطعة', brand: 'الماركة', model: 'موديل الجهاز',
    allParts: 'كل القطع', allBrands: 'كل الماركات', allModels: 'كل الموديلات',
    searchModels: 'ابحث عن موديل...', noResults: 'لا توجد موديلات مطابقة',
    chooseBrand: 'اختر الماركة لعرض موديلاتها', noModels: 'لا توجد موديلات مسجلة لهذه الاختيارات',
    clear: 'مسح الاختيارات', showMore: 'عرض المزيد', showLess: 'عرض أقل', loading: 'جاري تحميل الاختيارات...',
  },
  en: {
    title: 'Part and device model', hint: 'Choose a part and brand, then select a model.',
    part: 'Part type', brand: 'Brand', model: 'Device model',
    allParts: 'All parts', allBrands: 'All brands', allModels: 'All models',
    searchModels: 'Search models...', noResults: 'No matching models',
    chooseBrand: 'Choose a brand to show its models', noModels: 'No models are registered for these choices',
    clear: 'Clear selections', showMore: 'Show more', showLess: 'Show less', loading: 'Loading options...',
  },
  tr: {
    title: 'Parça ve cihaz modeli', hint: 'Parça türü ve markayı, ardından modeli seçin.',
    part: 'Parça türü', brand: 'Marka', model: 'Cihaz modeli',
    allParts: 'Tüm parçalar', allBrands: 'Tüm markalar', allModels: 'Tüm modeller',
    searchModels: 'Model ara...', noResults: 'Eşleşen model bulunamadı',
    chooseBrand: 'Modelleri görmek için marka seçin', noModels: 'Bu seçimler için kayıtlı model yok',
    clear: 'Seçimleri temizle', showMore: 'Daha fazla göster', showLess: 'Daha az göster', loading: 'Seçenekler yükleniyor...',
  },
};

type Words = typeof copy.tr;

interface OptionListProps {
  type: 'part' | 'brand' | 'model';
  label: string;
  value: string;
  options: CatalogOption[];
  allLabel: string;
  onChange: (value: string) => void;
  words: Words;
  searchable?: boolean;
  disabledMessage?: string;
  hrefFor?: (value: string) => string;
}

function OptionList({ type, label, value, options, allLabel, onChange, words, searchable, disabledMessage, hrefFor }: OptionListProps) {
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_OPTION_LIMIT);
  const normalizedQuery = normalizeFilterValue(query);
  const filteredOptions = options.filter(option =>
    !normalizedQuery || normalizeFilterValue(`${option.label} ${option.id}`).includes(normalizedQuery)
  );
  const visibleOptions = filteredOptions.slice(0, visibleCount);
  const hasMore = filteredOptions.length > visibleCount;
  const beamClass = BEAM_CLASSES[type] || 'filter-title-beam-part';
  const selectedOption = options.find(option => option.id === value);

  return (
    <section className="space-y-2.5" aria-label={label}>
      <div className="filter-title-shine-card relative px-3 py-2.5 select-none">
        {/* Animated gentle moving shine / beam with staggered delay */}
        <div className={cn('filter-title-beam', beamClass)} />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
            {label}
          </h4>

          {/* Active selection badge or total count */}
          {selectedOption ? (
            <span
              className="inline-flex max-w-[130px] shrink-0 items-center gap-1.5 truncate rounded-full bg-[#E11D48]/10 px-2 py-0.5 text-[10px] font-bold text-[#E11D48] ring-1 ring-[#E11D48]/20"
              title={selectedOption.label}
            >
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E11D48] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
              </span>
              <span className="truncate">{selectedOption.label}</span>
            </span>
          ) : (
            <span className="shrink-0 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground/75 tabular-nums">
              {options.length}
            </span>
          )}
        </div>
      </div>
      {disabledMessage ? (
        <p className="rounded-md bg-muted/50 px-3 py-2.5 text-[11px] text-muted-foreground">{disabledMessage}</p>
      ) : (
        <>
          {searchable && options.length > INITIAL_OPTION_LIMIT && (
            <label className="relative block">
              <Search size={14} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={event => { setQuery(event.target.value); setVisibleCount(INITIAL_OPTION_LIMIT); }}
                placeholder={words.searchModels}
                aria-label={`${label} — ${words.searchModels}`}
                className="w-full rounded-md border border-border bg-background py-2 ps-9 pe-3 text-xs outline-hidden focus:border-[#E11D48]"
              />
            </label>
          )}
          <div className="space-y-1">
            <button
              type="button"
              aria-pressed={value === 'all'}
              onClick={() => onChange('all')}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-start text-xs font-bold transition-colors',
                value === 'all' ? 'bg-[#E11D48] text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <span className="min-w-0 truncate">{allLabel}</span>
              {value === 'all' && <Check size={14} className="shrink-0" />}
            </button>
            {visibleOptions.map(option => {
              const selected = value === option.id;
              const style = cn(
                'flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-start text-xs font-bold transition-colors',
                selected ? 'bg-[#E11D48] text-white shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              );
              const content = <>
                <span className="min-w-0 flex-1 truncate" title={option.label}>{option.label}</span>
                <span className="shrink-0 text-[10px] tabular-nums opacity-75">{option.count}</span>
                {selected && <Check size={14} className="shrink-0" />}
              </>;
              return hrefFor ? (
                <a key={option.id} href={hrefFor(option.id)} aria-current={selected ? 'page' : undefined} className={style}
                  onClick={event => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault(); onChange(option.id);
                  }}>{content}</a>
              ) : <button key={option.id} type="button" aria-pressed={selected} onClick={() => onChange(option.id)} className={style}>{content}</button>;
            })}
            {filteredOptions.length === 0 && (
              <p className="px-3 py-2 text-[11px] text-muted-foreground">{searchable ? words.noResults : words.noModels}</p>
            )}
          </div>
          {(hasMore || visibleCount > INITIAL_OPTION_LIMIT) && (
            <button
              type="button"
              onClick={() => setVisibleCount(hasMore ? visibleCount + OPTION_PAGE_SIZE : INITIAL_OPTION_LIMIT)}
              className="flex w-full items-center justify-center gap-1 border-t border-border pt-2 text-[11px] font-bold text-muted-foreground transition-colors hover:text-[#E11D48]"
            >
              <span>{hasMore ? words.showMore : words.showLess}</span>
              {hasMore ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          )}
        </>
      )}
    </section>
  );
}

interface CatalogFiltersProps {
  locale: string;
  part: string;
  brand: string;
  model: string;
  parts: CatalogOption[];
  brands: CatalogOption[];
  models: CatalogOption[];
  onPart: (value: string) => void;
  onBrand: (value: string) => void;
  brandHref?: (value: string) => string;
  onModel: (value: string) => void;
  onClear: () => void;
  loading: boolean;
}

export function CatalogFilters(props: CatalogFiltersProps) {
  const words = copy[props.locale as keyof typeof copy] || copy.tr;
  const hasSelection = [props.part, props.brand, props.model].some(value => value !== 'all');

  return (
    <section aria-label={words.title} className="rounded-lg border border-border bg-card p-4 shadow-xs" dir={props.locale === 'ar' ? 'rtl' : 'ltr'}>
      <div className="mb-4 flex items-start justify-between gap-2 border-b border-border pb-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-foreground">
            <SlidersHorizontal size={14} className="shrink-0 text-[#E11D48]" />{words.title}
          </h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{props.loading ? words.loading : words.hint}</p>
        </div>
        {hasSelection && (
          <button type="button" onClick={props.onClear} className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-muted-foreground hover:text-[#E11D48]">
            <X size={12} />{words.clear}
          </button>
        )}
      </div>
      <div className="space-y-4">
        {props.parts.length > 0 && (
          <OptionList key={`part-${props.brand}`} type="part" label={words.part} value={props.part} options={props.parts} allLabel={words.allParts} onChange={props.onPart} words={words} />
        )}
        {props.brands.length > 0 && (
          <OptionList key={`brand-${props.part}`} type="brand" label={words.brand} value={props.brand} options={props.brands} allLabel={words.allBrands} onChange={props.onBrand} hrefFor={props.brandHref} words={words} />
        )}
        {props.brands.length > 0 && (
          <OptionList
            key={`model-${props.brand}-${props.part}`}
            type="model"
            label={words.model}
            value={props.model}
            options={props.models}
            allLabel={words.allModels}
            onChange={props.onModel}
            words={words}
            searchable
            disabledMessage={props.brand === 'all' ? words.chooseBrand : props.models.length === 0 ? words.noModels : undefined}
          />
        )}
      </div>
    </section>
  );
}
