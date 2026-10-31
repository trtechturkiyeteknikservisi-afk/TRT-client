import { getLocalizedUrl } from '@/lib/localized-routes';
import React from 'react';
import { Metadata } from 'next';
import { ShopHub } from '@/components/shop-hub';
import { CategoryShopView } from '@/components/category-shop-view';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const { locale } = await params;
  const query = await searchParams;
  return {
    alternates: { canonical: getLocalizedUrl('/urunler', locale), languages: Object.fromEntries(['tr', 'ar', 'en'].map(lang => [lang, getLocalizedUrl('/urunler', lang)])) },
    ...(Object.keys(query || {}).length ? { robots: { index: false, follow: true } } : {}),
    title: locale === 'ar' ? 'المنتجات والأسعار | TR TECH Teknik Servis' : locale === 'en' ? 'Products & Pricing | TR TECH Teknik Servis' : 'Ürünler ve Fiyatlar | TR TECH Teknik Servis',
    description: locale === 'ar' 
      ? 'شراء واستعراض أحدث الهواتف، اللابتوبات، المكانس الروبوتية، الساعات وقطع الغيار بأسعار منافسة وضمان حقيقي.'
      : 'Orijinal ve uyumlu teknoloji ürünleri, yedek parçalar ve ürün fiyatları en uygun avantajlarla TR TECH’de.'
  };
}

export default async function UrunSatisiPage({
  searchParams
}: {
  searchParams: Promise<{ category?: string; brand?: string; q?: string; part?: string; model?: string }>;
}) {
  const params = await searchParams;
  const category = params?.category;
  const brand = params?.brand;
  const q = params?.q;
  const part = params?.part;

  return (
    <CategoryShopView
      categorySlug={category || 'all'}
      initialBrand={brand}
      initialSearch={q}
      initialPart={part}
      initialModel={params?.model}
    />
  );
}
