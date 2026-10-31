export const SITE_NAME = 'TR TECH Teknik Servis';

/** Keep each page's subject while using one consistent public brand name. */
export function pageTitle(subject?: string): string {
  const clean = (subject || '').trim()
    .replace(/\s*\|\s*(?:TR TECH(?: Teknik Servis)?|TRT(?: Teknik Servis)?)\s*$/i, '')
    .replace(/^(?:TR TECH|TRT)\s*\|\s*/i, '');
  return !clean || clean === SITE_NAME ? SITE_NAME : `${clean} | ${SITE_NAME}`;
}
