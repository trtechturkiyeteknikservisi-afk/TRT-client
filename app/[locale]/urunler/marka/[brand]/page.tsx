import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { CategoryShopView } from '@/components/category-shop-view';
import { getCatalog, getCatalogItems } from '@/lib/catalog-server';
import { brandSlug, catalogUrl } from '@/lib/catalog-urls';
import { matchesBrand, matchesCategory, matchesModel, matchesPart } from '@/lib/catalog-filters';
import { pageTitle } from '@/lib/site-metadata';

interface Props {
  params: Promise<{ locale: string; brand: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function resolveBrand(params: Props['params']) {
  const { locale, brand } = await params;
  const catalog = await getCatalog(locale);
  const name = catalog.find(item => brandSlug(item.brand) === brandSlug(brand))?.brand;
  if (!name) notFound();
  return { locale, brand: name, catalog };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, brand } = await resolveBrand(params);
  const query = await searchParams;
  const path = catalogUrl(locale, new URLSearchParams({ brand }));
  const subject = locale === 'ar' ? `منتجات وقطع غيار ${brand}` : locale === 'en' ? `${brand} Products & Spare Parts` : `${brand} Ürünleri ve Yedek Parçaları`;
  const hasFilters = Object.keys(query).length > 0;
  return {
    title: pageTitle(subject),
    description: locale === 'ar' ? `تصفح منتجات وقطع غيار ${brand} المتوفرة، وحدد نوع الجهاز والقطعة والموديل للوصول إلى المنتج المناسب.` : locale === 'en' ? `Browse available ${brand} products and spare parts by device, part type and compatible model.` : `Mevcut ${brand} ürünlerini ve yedek parçalarını cihaz, parça türü ve uyumlu modele göre inceleyin.`,
    alternates: {
      canonical: path,
      languages: Object.fromEntries(['tr', 'ar', 'en'].map(lang => [lang, catalogUrl(lang, new URLSearchParams({ brand }))])),
    },
    ...(hasFilters ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { locale, brand, catalog } = await resolveBrand(params);
  setRequestLocale(locale);
  const raw = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) if (typeof value === 'string') query.set(key, value);
  const { brand: rawBrand } = await params;
  if (rawBrand !== brandSlug(brand) || query.has('brand')) {
    query.set('brand', brand);
    permanentRedirect(catalogUrl(locale, query));
  }
  const category = query.get('category') || 'all';
  const part = query.get('part') || 'all';
  const model = query.get('model') || 'all';
  const search = query.get('q') || '';
  const firstProducts = catalog.filter(item => matchesBrand(item, brand) && matchesCategory(item, category) &&
    matchesPart(item, part) && matchesModel(item, model) && (!search || item.catalog_search_text?.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => Number(Boolean(b.is_popular)) - Number(Boolean(a.is_popular))).slice(0, 16);
  const initialItems = await getCatalogItems(firstProducts.map(item => item.id), locale);
  return <>
    <header className="container mx-auto px-4 pt-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold">{locale === 'ar' ? `منتجات وقطع غيار ${brand}` : locale === 'en' ? `${brand} Products & Spare Parts` : `${brand} Ürünleri ve Yedek Parçaları`}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{locale === 'ar' ? 'اختر نوع الجهاز والقطعة والموديل لعرض المنتجات المناسبة.' : locale === 'en' ? 'Choose the device, part type and model to find compatible products.' : 'Uyumlu ürünleri bulmak için cihaz, parça türü ve modeli seçin.'}</p>
    </header>
    <CategoryShopView key={`${locale}-${brand}`} initialBrand={brand} categorySlug={category}
      initialPart={part} initialModel={model} initialSearch={search} initialCatalog={catalog} initialItems={initialItems} />
  </>;
}
