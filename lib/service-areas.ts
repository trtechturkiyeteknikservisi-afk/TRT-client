export interface AreaText { ar: string; tr: string; en: string }
export interface AreaGroup { id: string; name: AreaText; note: AreaText; visible: boolean }
export interface AreaProvince {
  id: string; groupId: string; name: AreaText; note: AreaText; visible: boolean;
  count: number | null; districts: AreaText[]; districtsPublished: boolean;
}
export interface AreaFaq { id: string; question: AreaText; answer: AreaText }
export interface ServiceAreasContent {
  title: AreaText; intro: AreaText; countLabel: AreaText; faqTitle: AreaText; servicesTitle: AreaText;
  groups: AreaGroup[]; provinces: AreaProvince[]; faqs: AreaFaq[];
  local: { visible: boolean; provinceId: string; title: AreaText; description: AreaText };
}
export function areaText(text: AreaText, locale: string): string {
  return text[locale as keyof AreaText]?.trim() || text.tr.trim() || text.en.trim() || text.ar.trim();
}
export function areasLabel(locale: string): string {
  return locale === 'ar' ? 'مناطق الخدمة' : locale === 'en' ? 'Service areas' : 'Hizmet Bölgelerimiz';
}
export function searchAreaText(value: string): string {
  return value.toLocaleLowerCase('tr').normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/ı/g, 'i').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
}
export function visibleAreaGroups(content: ServiceAreasContent, query = '') {
  const needle = searchAreaText(query);
  return content.groups.filter(group => group.visible).map(group => ({
    ...group,
    provinces: content.provinces.filter(province => province.visible && province.groupId === group.id &&
      (!needle || searchAreaText([...Object.values(group.name), ...Object.values(province.name),
        ...(province.districtsPublished ? province.districts.flatMap(district => Object.values(district)) : [])].join(' ')).includes(needle))),
  })).filter(group => group.provinces.length > 0);
}
export function serviceAreasSchema(content: ServiceAreasContent, locale: string, url: string) {
  const provinces = visibleAreaGroups(content).flatMap(group => group.provinces);
  return {
    '@context': 'https://schema.org', '@type': 'Service', '@id': `${url}#service`, url,
    name: areaText(content.title, locale), description: areaText(content.intro, locale),
    provider: { '@type': 'LocalBusiness', '@id': 'https://www.trtservis.com', name: 'TR TECH Teknik Servis' },
    areaServed: provinces.map(province => ({
      '@type': 'AdministrativeArea', name: province.name.tr, alternateName: areaText(province.name, locale),
      containedInPlace: { '@type': 'Country', name: 'Türkiye' },
      ...(province.districtsPublished && province.districts.length ? { containsPlace: province.districts.map(district => ({
        '@type': 'AdministrativeArea', name: district.tr, alternateName: areaText(district, locale),
      })) } : {}),
    })),
  };
}
