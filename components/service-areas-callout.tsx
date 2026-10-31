import { MapPin, ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getLocalizedPath } from '@/lib/localized-routes';
import { areasLabel } from '@/lib/service-areas';

export function ServiceAreasCallout({ locale }: { locale: string }) {
  const text = (ar: string, en: string, tr: string) => locale === 'ar' ? ar : locale === 'en' ? en : tr;
  return <section className="container mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <div className="flex flex-col justify-between gap-5 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
      <div><h2 className="flex items-center gap-2 text-lg font-black"><MapPin className="text-primary" size={22} />{areasLabel(locale)}</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{text('تعرّف على المحافظات والمناطق التي نخدمها في تركيا.', 'Explore the provinces and districts we serve in Türkiye.', 'Türkiye’de hizmet verdiğimiz il ve ilçeleri inceleyin.')}</p></div>
      <Link href={getLocalizedPath('/service-areas', locale)} className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground sm:self-auto">{text('عرض مناطق الخدمة', 'View service areas', 'Hizmet bölgelerini gör')}<ArrowUpRight size={16} /></Link>
    </div>
  </section>;
}
