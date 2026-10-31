'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { getLocalizedPath } from '@/lib/localized-routes';
import { areasLabel } from '@/lib/service-areas';

export default function ServiceAreasError({ reset }: { error: Error; reset: () => void }) {
  const locale = useLocale();
  const text = (ar: string, en: string, tr: string) => locale === 'ar' ? ar : locale === 'en' ? en : tr;
  return <section className="container mx-auto space-y-5 px-4 py-24 text-center">
    <h1 className="text-3xl font-black">{areasLabel(locale)}</h1>
    <p className="text-muted-foreground">{text('تعذر تحميل المناطق مؤقتًا. حاول مجددًا أو تواصل معنا.', 'Service areas are temporarily unavailable. Please retry or contact us.', 'Hizmet bölgeleri geçici olarak yüklenemiyor. Tekrar deneyin veya bize ulaşın.')}</p>
    <button type="button" onClick={reset} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">{text('إعادة المحاولة', 'Retry', 'Tekrar dene')}</button>
    <Link href={getLocalizedPath('/contact', locale)} className="mx-4 text-primary underline">{text('تواصل معنا', 'Contact us', 'Bize ulaşın')}</Link>
  </section>;
}
