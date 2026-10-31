import type { StoreProduct } from './store-data';

interface PricingProductDto {
  id: number | string;
  model_name?: string;
  service_name_tr?: string;
  service_name_en?: string;
  service_name_ar?: string;
  brand?: string;
  device_type?: string;
  part_type?: string;
  catalog_part_type?: string;
  item_type?: string;
  series?: string;
  compatible_models?: string[];
  catalog_search_text?: string;
  service_slug?: string;
  category_name_tr?: string;
  specs_tr?: string;
  specs_en?: string;
  specs_ar?: string;
  notes_tr?: string;
  notes_en?: string;
  notes_ar?: string;
  description_tr?: string;
  description_en?: string;
  description_ar?: string;
  base_price?: number | string;
  currency?: string;
  max_price?: number | string;
  quality_options?: Array<{ quality_tr?: string; quality_en?: string; quality_ar?: string }>;
  show_badge?: boolean | number;
  badge_text_tr?: string;
  badge_text_en?: string;
  badge_text_ar?: string;
  in_stock?: boolean;
  is_popular?: boolean;
  image_url?: string;
  images?: string[];
}

export function mapPricingProduct(item: PricingProductDto, locale: string): StoreProduct {
  const modelName = item.model_name || '';
  const images = Array.isArray(item.images) && item.images.length > 0
    ? item.images : item.image_url ? [item.image_url] : [];
  const quality = item.quality_options?.[0]?.quality_tr || '';
  return {
    id: 'db-' + item.id,
    title_tr: item.service_name_tr || modelName,
    title_en: item.service_name_en || modelName,
    title_ar: item.service_name_ar || modelName,
    brand: item.brand || '',
    category: item.device_type === 'phone' ? 'telefon' : item.device_type || 'yedek_parca',
    part_type: item.item_type === 'cihaz' || item.item_type === 'servis' ? '' :
      (item.catalog_part_type ?? item.part_type ?? 'diger'),
    item_type: item.item_type || (item.category_name_tr?.includes('Yedek') ||
      item.service_slug?.includes('ekran') || item.service_slug?.includes('batarya') ? 'yedek_parca' : 'cihaz'),
    series: item.series,
    model: modelName,
    compatible_models: Array.isArray(item.compatible_models) ? item.compatible_models : [],
    catalog_search_text: item.catalog_search_text || '',
    specs_tr: item.specs_tr || item.notes_tr || 'Orijinal ve Uyumlu Ürün',
    specs_en: item.specs_en || item.notes_en || 'Original & Compatible',
    specs_ar: item.specs_ar || item.notes_ar || 'أجهزة وقطع غيار أصلية',
    description_tr: item.description_tr || item.notes_tr || '',
    description_en: item.description_en || item.notes_en || '',
    description_ar: item.description_ar || item.notes_ar || '',
    price: Number(item.base_price) || 0,
    currency: item.currency || 'TRY',
    max_price: Number(item.max_price) || 0,
    quality: quality.includes('OEM') ? 'OEM' : quality.includes('Muadil') ? 'Muadil' : 'Orijinal',
    show_badge: item.show_badge !== false && item.show_badge !== 0,
    badge_text_tr: item.badge_text_tr ?? (quality.includes('OEM') ? 'OEM' : quality.includes('Muadil') ? 'Muadil' :
      item.item_type === 'cihaz' ? 'Cihaz' : item.item_type === 'aksesuar' ? 'Aksesuar' : 'Orijinal'),
    badge_text_en: item.badge_text_en ?? (item.quality_options?.[0]?.quality_en?.includes('OEM') ? 'OEM' :
      item.quality_options?.[0]?.quality_en?.includes('Compatible') ? 'Compatible' :
        item.item_type === 'cihaz' ? 'Device' : item.item_type === 'aksesuar' ? 'Accessory' : 'Original'),
    badge_text_ar: item.badge_text_ar ?? (item.quality_options?.[0]?.quality_ar?.includes('OEM') ? 'OEM' :
      item.quality_options?.[0]?.quality_ar?.includes('تجاري') ? 'تجاري' :
        item.item_type === 'cihaz' ? 'جهاز' : item.item_type === 'aksesuar' ? 'إكسسوار' : 'أصلي'),
    badge: locale === 'ar' ? item.badge_text_ar || 'أصلي' :
      locale === 'en' ? item.badge_text_en || 'Original' : item.badge_text_tr || 'Orijinal',
    in_stock: item.in_stock ?? true,
    is_popular: item.is_popular,
    image: images[0] || item.image_url || '/images/phones-category.jpg',
    images,
  };
}
