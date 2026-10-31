import { pageTitle } from '@/lib/site-metadata';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  const t = await getTranslations({
    locale,
    namespace: 'Metadata.Policies',
  });

  return {
    title: pageTitle(t('title')),
    description: t('description'),
    keywords: t('keywords'),

    alternates: {
      canonical: `/${locale}/policies`,
      languages: {
        tr: '/tr/policies',
        en: '/en/policies',
        ar: '/ar/policies',
        'x-default': '/tr/policies',
      },
    },
  };
}

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
