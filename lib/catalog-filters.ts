import type { StoreProduct } from './store-data';

export interface CatalogOption {
  id: string;
  label: string;
  count: number;
}

export function normalizeFilterValue(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}

export function matchesCategory(item: StoreProduct, category: string): boolean {
  if (!category || category === 'all') return true;
  const normalizeCategory = (value: string) => {
    const key = normalizeFilterValue(value);
    return key === 'phone' ? 'telefon' : key === 'computer' ? 'laptop' : key;
  };
  const selected = normalizeCategory(category);
  return selected === 'yedek_parca'
    ? item.item_type !== 'cihaz' && item.item_type !== 'servis' &&
      (normalizeCategory(item.category) === selected || item.item_type === 'yedek_parca')
    : normalizeCategory(item.category) === selected;
}

export function matchesBrand(item: StoreProduct, brand: string): boolean {
  return !brand || brand === 'all' || normalizeFilterValue(item.brand || '') === normalizeFilterValue(brand);
}

export function matchesPart(item: StoreProduct, part: string): boolean {
  return !part || part === 'all' ||
    (item.item_type !== 'cihaz' && item.item_type !== 'servis' &&
      normalizeFilterValue(item.part_type || '') === normalizeFilterValue(part));
}

export function matchesModel(item: StoreProduct, model: string): boolean {
  return !model || model === 'all' ||
    (item.compatible_models || []).some(value => normalizeFilterValue(value) === normalizeFilterValue(model));
}

function optionsFor(products: StoreProduct[], values: (item: StoreProduct) => string[]): CatalogOption[] {
  const options = new Map<string, CatalogOption>();
  for (const product of products) {
    const seen = new Set<string>();
    for (const raw of values(product)) {
      const value = raw?.trim();
      if (!value) continue;
      const key = normalizeFilterValue(value);
      if (seen.has(key)) continue;
      seen.add(key);
      const option = options.get(key);
      if (option) option.count++;
      else options.set(key, { id: value, label: value, count: 1 });
    }
  }
  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  return [...options.values()].sort((a, b) => collator.compare(a.label, b.label));
}

export function catalogFilterOptions(products: StoreProduct[], category: string, part: string, brand: string) {
  const categoryItems = products.filter(item => matchesCategory(item, category));
  return {
    parts: optionsFor(categoryItems.filter(item => matchesBrand(item, brand) && item.item_type !== 'cihaz' && item.item_type !== 'servis'), item => [item.part_type || '']),
    brands: optionsFor(categoryItems.filter(item => matchesPart(item, part)), item => [item.brand || '']),
    models: optionsFor(categoryItems.filter(item => matchesPart(item, part) && matchesBrand(item, brand)),
      item => item.compatible_models || []),
  };
}
