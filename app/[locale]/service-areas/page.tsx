import type { Metadata } from 'next';
import { MapPin, Globe2, Truck, ChevronDown, Layers, Building2, CheckCircle2 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { getLocalizedPath, getLocalizedUrl } from '@/lib/localized-routes';
import { areaText, areasLabel, serviceAreasSchema, visibleAreaGroups } from '@/lib/service-areas';
import { fetchServiceAreas } from '@/lib/service-areas-server';
import { fetchPublicServices, serviceLinks } from '@/lib/public-services';
import { pageTitle } from '@/lib/site-metadata';
import { ServiceAreasDirectory } from '@/components/service-areas-directory';
import { ServiceAreasContact } from '@/components/service-areas-contact';

export const revalidate = 60;
const SITE_URL = 'https://www.trtservis.com';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const content = await fetchServiceAreas();
  const title = pageTitle(areaText(content.title, locale));
  const description = areaText(content.intro, locale);
  const canonical = getLocalizedUrl('/service-areas', locale);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        ar: getLocalizedUrl('/service-areas', 'ar'),
        tr: getLocalizedUrl('/service-areas', 'tr'),
        en: getLocalizedUrl('/service-areas', 'en'),
        'x-default': getLocalizedUrl('/service-areas', 'tr'),
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${canonical}`,
      type: 'website',
    },
    robots: { index: true, follow: true },
  };
}

export default async function ServiceAreasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [content, services] = await Promise.all([fetchServiceAreas(), fetchPublicServices(locale)]);
  const text = (ar: string, en: string, tr: string) => (locale === 'ar' ? ar : locale === 'en' ? en : tr);
  const groups = visibleAreaGroups(content);
  const provinces = groups.flatMap(group => group.provinces);
  const districtCount = provinces.reduce((sum, province) => sum + (province.districtsPublished ? province.districts.length : 0), 0);
  const counted = provinces.filter(province => province.count !== null);

  const stats = [
    { value: provinces.length, label: text('محافظة', 'Provinces', 'İl'), icon: Building2 },
    { value: groups.length, label: text('أقاليم', 'Regions', 'Bölge'), icon: Layers },
    ...(districtCount ? [{ value: districtCount, label: text('منطقة محلية', 'Districts', 'İlçe'), icon: MapPin }] : []),
    ...(counted.length ? [{ value: counted.reduce((sum, province) => sum + province.count!, 0), label: areaText(content.countLabel, locale), icon: CheckCircle2 }] : []),
  ];

  const localProvince = provinces.find(province => province.id === content.local.provinceId);
  const footer = await getTranslations({ locale, namespace: 'Footer' });
  const links = serviceLinks(services ?? [
    { slug: 'phone', title: footer('phone_repair') },
    { slug: 'laptop', title: footer('laptop_repair') },
    { slug: 'tablet', title: footer('tablet_repair') },
    { slug: 'robot', title: footer('robot_repair') },
    { slug: 'watch', title: footer('watch_repair') },
    { slug: 'kulaklik', title: footer('headphones_repair') },
  ], locale);

  return (
    <div className="pb-16 sm:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(serviceAreasSchema(content, locale, `${SITE_URL}${getLocalizedUrl('/service-areas', locale)}`)).replace(/</g, '\\u003c'),
        }}
      />

      {/* Hero Banner Section */}
      <section className="relative min-h-[300px] sm:min-h-[380px] lg:min-h-[420px] flex items-center justify-center overflow-hidden border-b px-4 pb-16 pt-10 sm:pb-20 sm:pt-14">
        {/* Banner Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-1000 scale-105"
          style={{ backgroundImage: `url('/images/service-areas-banner.jpg')` }}
        />
        {/* Dark Overlays for contrast & theme blending */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-black/40 to-black/75" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.15),transparent_70%)]" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <nav aria-label={text('مسار الصفحة', 'Breadcrumb', 'Sayfa yolu')} className="mb-4 flex justify-center gap-2 text-xs font-semibold text-white/70">
            <Link href="/" className="hover:text-primary transition-colors">{text('الرئيسية', 'Home', 'Ana Sayfa')}</Link>
            <span>/</span>
            <span aria-current="page" className="text-white">{areasLabel(locale)}</span>
          </nav>

          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/20 backdrop-blur-md px-4 py-1.5 text-xs font-bold text-primary shadow-lg shadow-primary/10">
            <Globe2 size={15} />
            {areasLabel(locale)}
          </span>

          <h1 className="mx-auto mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl drop-shadow-md">
            {areasLabel(locale)}
          </h1>
        </div>
      </section>

      {/* Main Container */}
      <div className="container relative mx-auto -mt-8 max-w-6xl space-y-12 px-4 sm:px-6">
        {/* Stats Bar */}
        <div className={`grid gap-px overflow-hidden rounded-2xl border bg-border shadow-xs ${
          stats.length === 1 ? 'grid-cols-1 max-w-sm mx-auto' :
          stats.length === 2 ? 'grid-cols-2 max-w-2xl mx-auto' :
          stats.length === 3 ? 'grid-cols-1 sm:grid-cols-3 max-w-4xl mx-auto' :
          'grid-cols-2 sm:grid-cols-4'
        }`}>
          {stats.map(stat => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex flex-col items-center justify-center bg-card p-5 text-center">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={16} />
                </div>
                <strong className="block text-2xl sm:text-3xl font-black text-primary">
                  {new Intl.NumberFormat(locale).format(stat.value)}
                </strong>
                <span className="mt-1 block text-xs font-bold text-muted-foreground">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Directory */}
        <ServiceAreasDirectory content={content} locale={locale} />

        {/* Local Service Section (from content.local) */}
        {content.local.visible && localProvince && (
          <section className="rounded-2xl border border-primary/30 bg-primary/5 p-6 sm:p-8">
            <h2 className="mb-3 flex items-center gap-2 text-xl font-black text-foreground">
              <Truck className="text-primary" size={22} />
              {areaText(content.local.title, locale)}
            </h2>
            <p className="text-sm leading-7 text-muted-foreground whitespace-pre-line font-medium">
              {areaText(content.local.description, locale)}
            </p>
            {localProvince.districtsPublished && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {localProvince.districts.map((district, index) => (
                  <li key={index} className="rounded-full border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-2xs">
                    {areaText(district, locale)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* FAQ Section (from content.faqs) */}
        {content.faqs.length > 0 && (
          <section className="rounded-2xl border bg-card p-6 sm:p-8">
            <h2 className="mb-6 text-xl font-black text-foreground">{areaText(content.faqTitle, locale)}</h2>
            <div className="divide-y">
              {content.faqs.map(faq => (
                <details key={faq.id} className="group py-5 first-of-type:pt-0 last-of-type:pb-0">
                  <summary className="flex cursor-pointer items-center justify-between text-sm font-bold text-foreground transition-colors group-open:text-primary">
                    <span>{areaText(faq.question, locale)}</span>
                    <ChevronDown size={16} className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pt-3.5 text-xs leading-7 text-muted-foreground whitespace-pre-line font-medium">
                    {areaText(faq.answer, locale)}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Services & Contact Section */}
        <section className="rounded-2xl border bg-card p-6 sm:p-8">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-black text-foreground">
            <MapPin size={21} className="text-primary" />
            {areaText(content.servicesTitle, locale)}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {links.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl border bg-background/80 px-4 py-3 text-xs font-bold text-foreground transition-all hover:border-primary hover:text-primary"
              >
                {link.name}
              </Link>
            ))}
          </div>
          <div className="mt-6 border-t pt-6">
            <ServiceAreasContact locale={locale} />
          </div>
        </section>
      </div>
    </div>
  );
}
