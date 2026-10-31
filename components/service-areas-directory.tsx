'use client';

import { useState } from 'react';
import { MapPin, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { areaText, visibleAreaGroups, type ServiceAreasContent } from '@/lib/service-areas';

interface ServiceAreasDirectoryProps {
  content: ServiceAreasContent;
  locale: string;
}

/** The initial full directory is prerendered as HTML. JavaScript adds search and region filtering. */
export function ServiceAreasDirectory({ content, locale }: ServiceAreasDirectoryProps) {
  const [query, setQuery] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [expandedDistricts, setExpandedDistricts] = useState<Record<string, boolean>>({});

  const allFilteredGroups = visibleAreaGroups(content, query);
  const groups = selectedGroupId === 'all'
    ? allFilteredGroups
    : allFilteredGroups.filter(g => g.id === selectedGroupId);

  const count = groups.reduce((sum, group) => sum + group.provinces.length, 0);

  const text = (ar: string, en: string, tr: string) => (locale === 'ar' ? ar : locale === 'en' ? en : tr);
  const number = (value: number) => new Intl.NumberFormat(locale).format(value);

  const toggleExpand = (provinceId: string) => {
    setExpandedDistricts(prev => ({ ...prev, [provinceId]: !prev[provinceId] }));
  };

  return (
    <div className="space-y-8" id="area-directory">
      {/* Search and Region Filter */}
      <div className="rounded-2xl border bg-card p-5 sm:p-6 shadow-xs">
        <label htmlFor="area-search" className="mb-3 block text-sm font-bold text-foreground">
          {text('ابحث عن المحافظة أو المنطقة', 'Search for a province or district', 'İl veya ilçe arayın')}
        </label>
        <div className="relative">
          <Search size={20} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            id="area-search"
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={text('مثال: أنقرة أو Ankara', 'For example: Ankara or Bursa', 'Örn. Ankara veya Bursa')}
            autoComplete="off"
            className="w-full rounded-xl border bg-background py-3.5 ps-12 pe-12 text-sm outline-hidden transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={text('مسح البحث', 'Clear search', 'Aramayı temizle')}
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Region Filter Buttons */}
        {content.groups.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t pt-4">
            <button
              type="button"
              onClick={() => setSelectedGroupId('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                selectedGroupId === 'all'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
              }`}
            >
              {text('الكل', 'All', 'Tümü')}
            </button>
            {content.groups.filter(g => g.visible).map(group => {
              const isSelected = selectedGroupId === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setSelectedGroupId(isSelected ? 'all' : group.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  {areaText(group.name, locale)}
                </button>
              );
            })}
          </div>
        )}

        <p aria-live="polite" role="status" className="mt-3 text-xs text-muted-foreground">
          {number(count)} {text('محافظة', 'provinces', 'il')}
        </p>
      </div>

      {/* No matching results */}
      {groups.length === 0 && (
        <p className="rounded-2xl border border-dashed py-12 text-center text-muted-foreground">
          {text('لا توجد مناطق مطابقة للبحث.', 'No matching areas found.', 'Aramanızla eşleşen bölge bulunamadı.')}
        </p>
      )}

      {/* Groups List */}
      {groups.map((group, groupIndex) => (
        <section key={group.id} aria-labelledby={`area-group-${group.id}`} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-xs font-black text-primary">
                {number(groupIndex + 1).padStart(2, '0')}
              </span>
              <div>
                <h2 id={`area-group-${group.id}`} className="text-lg font-black sm:text-xl text-foreground">
                  {areaText(group.name, locale)}
                </h2>
                {areaText(group.note, locale) && (
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                    {areaText(group.note, locale)}
                  </p>
                )}
              </div>
            </div>
            <span className="rounded-full border px-3 py-1 text-xs font-bold text-muted-foreground">
              {number(group.provinces.length)} {text('محافظة', 'provinces', 'il')}
            </span>
          </div>

          <div className={`grid gap-4 ${group.provinces.length > 1 ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
            {group.provinces.map(province => {
              const districts = province.districtsPublished ? province.districts : [];
              const isExpanded = Boolean(query.trim()) || Boolean(expandedDistricts[province.id]);
              const remainingCount = districts.length - 8;

              return (
                <article
                  key={province.id}
                  id={`area-${province.id}`}
                  className="rounded-2xl border bg-card p-5 transition-all duration-200 hover:border-primary/40 hover:shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="flex items-center gap-2 font-black text-foreground">
                          <MapPin size={16} className="shrink-0 text-primary" />
                          {areaText(province.name, locale)}
                        </h3>
                        {locale === 'ar' && province.name.tr !== areaText(province.name, locale) && (
                          <p className="mt-1.5 text-xs text-muted-foreground" lang="tr" dir="ltr">
                            {province.name.tr}
                          </p>
                        )}
                      </div>
                      {province.count !== null && (
                        <div className="shrink-0 rounded-xl bg-primary/10 px-3 py-2 text-center">
                          <strong className="block text-lg font-black text-primary">
                            {number(province.count)}
                          </strong>
                          <span className="block text-[10px] text-muted-foreground">
                            {areaText(content.countLabel, locale)}
                          </span>
                        </div>
                      )}
                    </div>

                    {areaText(province.note, locale) && (
                      <p className="mt-3 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
                        {areaText(province.note, locale)}
                      </p>
                    )}

                    {province.districtsPublished && districts.length > 0 && (
                      <div className="mt-4 border-t pt-4">
                        <ul id={`districts-${province.id}`} className="flex flex-wrap gap-1.5" aria-label={text('المناطق التابعة', 'Districts', 'İlçeler')}>
                          {districts.map((district, index) => (
                            <li
                              key={index}
                              hidden={!isExpanded && index >= 8}
                              title={district.tr}
                              className="rounded-lg border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground"
                            >
                              {areaText(district, locale)}
                            </li>
                          ))}
                        </ul>

                        {remainingCount > 0 && !query.trim() && (
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={`districts-${province.id}`}
                            onClick={() => toggleExpand(province.id)}
                            className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-primary transition-colors hover:underline"
                          >
                            {isExpanded ? (
                              <>
                                <span>{text('عرض أقل', 'Show less', 'Daha az göster')}</span>
                                <ChevronUp size={13} />
                              </>
                            ) : (
                              <>
                                <span>{text(`+ ${remainingCount} مناطق أخرى`, `+ ${remainingCount} more`, `+ ${remainingCount} daha`)}</span>
                                <ChevronDown size={13} />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
