import { isStorefrontProduct } from './product-types';
import { cache } from 'react';
import { mapPricingProduct } from './catalog-products';
import type { StoreProduct } from './store-data';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

async function catalogRequest(path: string): Promise<unknown[]> {
  const response = await fetch(`${api}/pricing/catalog${path}`, {
    next: { revalidate: 60 }, signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Catalog temporarily unavailable');
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid catalog response');
  return data;
}

export const getCatalog = cache(async (locale: string): Promise<StoreProduct[]> =>
  (await catalogRequest('')).filter(item => isStorefrontProduct(item as { item_type?: unknown })).map(item => mapPricingProduct(item as Parameters<typeof mapPricingProduct>[0], locale))
);

export async function getCatalogItems(ids: string[], locale: string): Promise<StoreProduct[]> {
  if (!ids.length) return [];
  const query = new URLSearchParams({ ids: ids.map(id => id.replace(/^db-/, '')).join(',') });
  return (await catalogRequest(`/items?${query}`)).filter(item => isStorefrontProduct(item as { item_type?: unknown })).map(item => mapPricingProduct(item as Parameters<typeof mapPricingProduct>[0], locale));
}
