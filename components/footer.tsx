import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { getTranslations } from 'next-intl/server';
import { getLocalizedPath } from '@/lib/localized-routes';
import { fetchPublicServices, serviceLinks as buildServiceLinks } from '@/lib/public-services';
import { areasLabel } from '@/lib/service-areas';

export async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Footer' });
  const services = await fetchPublicServices(locale);
  const fallback = [
    { slug: 'phone', title: t('phone_repair') },
    { slug: 'laptop', title: t('laptop_repair') },
    { slug: 'tablet', title: t('tablet_repair') },
    { slug: 'robot', title: t('robot_repair') },
    { slug: 'watch', title: t('watch_repair') },
    { slug: 'kulaklik', title: t('headphones_repair') },
  ];
  const serviceLinks = [
    ...buildServiceLinks(services ?? fallback, locale),
    { name: t('pricing_list'), href: getLocalizedPath('/urunler', locale) },
  ];

  const footerLinks = [
    {
      title: t('services'),
      links: serviceLinks,
    },
    {
      title: t('company'),
      links: [
        { name: locale === 'ar' ? 'المنتجات والأسعار' : locale === 'en' ? 'Products & Pricing' : 'Ürünler ve Fiyatlar', href: getLocalizedPath('/urunler', locale) },
        { name: t('about_us'), href: getLocalizedPath('/about-us', locale) },
        { name: areasLabel(locale), href: getLocalizedPath('/service-areas', locale) },
        { name: t('works'), href: getLocalizedPath('/our-works', locale) },
        { name: t('blog'), href: getLocalizedPath('/blog', locale) },
        { name: t('policy'), href: getLocalizedPath('/policies', locale) },
        { name: t('contact'), href: '/#contact' },
      ],
    },
    {
      title: t('support'),
      links: [
        { name: t('merchants'), href: '#', soon: true },
        { name: t('track_shipment'), href: '#', soon: true },
        { name: t('faqs'), href: '/#faqs' },
        // { name: t('sitemap'), href: '/sitemap.xml' },
      ],
    },
    {
      title: t('legal_policies'),
      links: [
        { name: t('kvkk'), href: getLocalizedPath('/policies/kvkk', locale) },
        { name: t('service_terms'), href: getLocalizedPath('/terms', locale) },
        { name: t('warranty_terms'), href: getLocalizedPath('/policies/warranty', locale) },
        { name: t('privacy_policy'), href: getLocalizedPath('/privacy', locale) },
        { name: t('shipping_terms'), href: getLocalizedPath('/policies/shipping', locale) },
      ],
    },
  ];

  return (
    <footer className="bg-card pt-16 pb-8 relative overflow-hidden border-t-4 border-primary">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[300px] bg-primary/5 blur-[80px] -z-10" />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          <div className="space-y-6 col-span-2 md:col-span-4 lg:col-span-1">
            <Link href="/" className="flex items-center">
              <Image 
                src="/day-logo.png" 
                alt="TRT Service"
                width={150}
                height={40}
                className="h-10 w-auto object-contain transition-all hover:scale-105 dark:hidden block"
              />
              <Image 
                src="/night-logo.png" 
                alt="TRT Service"
                width={150}
                height={40}
                className="h-10 w-auto object-contain transition-all hover:scale-105 hidden dark:block"
              />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed font-semibold">
              {t('description')}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              {[
                { image: '/whatsap.webp', href: 'https://wa.me/908508401505', label: 'WhatsApp' },
                { image: '/instagram.webp', href: 'https://www.instagram.com/trtservis?igsh=MXcxZ25rNjNydjYxZQ%3D%3D&utm_source=qr', label: 'Instagram' },
                { image: '/tiktok.webp', href: 'https://www.tiktok.com/@trtservis', label: 'TikTok' },
                { image: '/facebook.webp', href: 'https://www.facebook.com/TRTechServis/', label: 'Facebook' },
                { image: '/youtube.webp', href: 'https://youtube.com/@trtservis?si=kb9K3XN-LX4NX-du', label: 'YouTube' },
                { image: '/telegram.webp', href: 'https://t.me/trtservis', label: 'Telegram' },
                { image: '/snapchat.webp', href: 'https://snapchat.com/t/pL3vgBfZ', label: 'Snapchat' },
                { image: '/linkedin.webp', href: 'https://www.linkedin.com/company/trtservis/', label: 'LinkedIn' },
                { image: '/pinterest.webp', href: 'https://tr.pinterest.com/trtservis/?invite_code=6906950e8ba94d7b8b9a3364db735f0d&sender=1122240938304289862', label: 'Pinterest' },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-white shadow-md border border-border/10 hover:-translate-y-1 hover:scale-110 hover:shadow-lg transition-all duration-300 p-0.5 cursor-pointer"
                  aria-label={social.label}
                >
                  <div className="w-full h-full rounded-full overflow-hidden relative flex items-center justify-center">
                    <Image 
                      src={social.image} 
                      alt={social.label}
                      width={32}
                      height={32}
                      className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal" 
                    />
                  </div>
                </a>
              ))}
            </div>
          </div>

          {footerLinks.map((column) => (
            <div key={column.title} className="space-y-4">
              <h4 className="text-sm font-bold text-foreground uppercase tracking-wider">{column.title}</h4>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-2"
                    >
                      <span>{link.name}</span>
                      {link.soon && (
                        <span className="text-[8px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-md font-black uppercase tracking-tighter border border-primary/20">
                          {t('coming_soon')}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t pt-8 text-center text-muted-foreground">
          <p className="text-xs font-bold uppercase tracking-widest">{t('copyright', { year: new Date().getFullYear() })}</p>
          <p className="mt-2 text-[10px]">
            IP geolocation data by <a href="https://www.maxmind.com" target="_blank" rel="noopener noreferrer" className="underline">MaxMind</a> (GeoLite2).
          </p>
        </div>
      </div>
    </footer>
  );
}
