import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { ServiceAreasContent } from './service-areas';

/** Failed refreshes retain the last successful content instead of publishing an empty noindex page. */
const loadServiceAreas = unstable_cache(async (api: string): Promise<ServiceAreasContent> => {
    const response = await fetch(`${api}/service-areas`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Service areas are temporarily unavailable');
    const content = await response.json();
    if (!content || !Array.isArray(content.groups) || !Array.isArray(content.provinces) || !Array.isArray(content.faqs)) throw new Error('Invalid service areas response');
    return content;
}, ['service-areas-v2'], { revalidate: 60, tags: ['service-areas'] });

export const fetchServiceAreas = cache(async (): Promise<ServiceAreasContent> => {
  return loadServiceAreas(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api');
});
