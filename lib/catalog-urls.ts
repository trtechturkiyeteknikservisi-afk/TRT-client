import { getLocalizedUrl } from './localized-routes';
import { normalizeFilterValue } from './catalog-filters';

export function brandSlug(brand: string): string {
  return normalizeFilterValue(brand).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

export function catalogUrl(locale: string, filters: URLSearchParams): string {
  const params = new URLSearchParams(filters);
  const brand = params.get('brand');
  let path = getLocalizedUrl('/urunler', locale);
  if (brand && brand !== 'all' && brandSlug(brand)) {
    path += `/marka/${encodeURIComponent(brandSlug(brand))}`;
    params.delete('brand');
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function brandFromPath(pathname: string): string | null {
  const match = pathname.match(/\/marka\/([^/]+)\/?$/);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return null; }
}
