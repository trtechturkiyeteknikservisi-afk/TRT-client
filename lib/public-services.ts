import { getLocalizedPath } from './localized-routes';

export interface PublicService {
  slug: string;
  title: string;
}

export interface ServiceLink {
  name: string;
  href: string;
}

/** Link to the service's own indexable page, regardless of a card's custom CTA. */
export function serviceLinks(services: PublicService[], locale: string): ServiceLink[] {
  const seen = new Set<string>();
  return services.flatMap(service => {
    const slug = typeof service.slug === 'string' ? service.slug.trim() : '';
    const title = typeof service.title === 'string' ? service.title.trim() : '';
    if (!slug || !title || /[/?#\\]/.test(slug) || seen.has(slug)) return [];
    seen.add(slug);
    return [{ name: title, href: getLocalizedPath(`/services/${slug}`, locale) }];
  });
}

export async function fetchPublicServices(locale: string): Promise<PublicService[] | null> {
  try {
    const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const response = await fetch(`${api}/content/services?locale=${locale}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}
