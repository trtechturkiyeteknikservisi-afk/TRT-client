import { permanentRedirect } from 'next/navigation';
import { catalogUrl } from '@/lib/catalog-urls';

export default async function LegacyPricingPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams || {})) {
    if (typeof value === 'string') query.set(key, value);
  }
  permanentRedirect(catalogUrl(locale, query));
}
