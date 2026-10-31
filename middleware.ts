import { catalogUrl } from './lib/catalog-urls';
import { getLocalizedUrl } from './lib/localized-routes';
import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { resolveInternalRoute, ROUTE_MAPPINGS } from './lib/localized-routes';

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Preserve existing shared brand URLs with one permanent redirect to the readable route.
  let productPath = pathname;
  try { productPath = decodeURIComponent(pathname); } catch {}
  const productListing = /^\/(ar|tr|en)\/(?:urunler|products|المنتجات)\/?$/.exec(productPath);
  const legacyBrand = request.nextUrl.searchParams.get('brand');
  if (productListing && legacyBrand && legacyBrand !== 'all') {
    const target = catalogUrl(productListing[1], request.nextUrl.searchParams);
    if (target.split('?')[0] !== pathname) return NextResponse.redirect(new URL(target, request.url), 308);
  }

  // Historical catalog aliases now lead only to the physical-product storefront.
  const legacyCatalog = /^\/(ar|tr|en)\/(?:tamir-fiyatlari|pricing|اسعار-الصيانة)(\/.*)?$/.exec(productPath);
  if (legacyCatalog) {
    const target = legacyCatalog[2]
      ? `${getLocalizedUrl('/urunler', legacyCatalog[1])}${legacyCatalog[2]}${request.nextUrl.search}`
      : catalogUrl(legacyCatalog[1], request.nextUrl.searchParams);
    return NextResponse.redirect(new URL(target, request.url), 308);
  }

  // 0. Detect and fix duplicated locale prefixes (e.g. /ar/ar, /ar/ar/, /ar/ar/services, /tr/tr/...)
  // Immediately redirect 301 to the cleaned single-locale URL to prevent 404s and fix SEO
  const duplicateLocaleMatch = pathname.match(/^\/(ar|tr|en)(?:\/(?:ar|tr|en))+(\/.*)?$/);
  if (duplicateLocaleMatch) {
    const locale = duplicateLocaleMatch[1];
    const rest = duplicateLocaleMatch[2] || '';
    const cleanUrl = new URL(`/${locale}${rest}`, request.url);
    cleanUrl.search = request.nextUrl.search;
    return NextResponse.redirect(cleanUrl, 301);
  }

  // 1. Redirect root-level localized Arabic/Turkish/English paths to their locale prefix for perfect SEO
  let decodedPath = pathname;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch (e) {}

  // If path doesn't start with /ar, /tr, /en, check if it matches a localized slug
  if (!pathname.match(/^\/(ar|tr|en)(\/|$)/)) {
    const cleanNoSlash = decodedPath.replace(/\/+$/, '') || '/';
    for (const m of ROUTE_MAPPINGS) {
      if (cleanNoSlash === m.ar) {
        return NextResponse.redirect(new URL(`/ar${m.ar}`, request.url), 301);
      }
      if (cleanNoSlash === m.tr && m.tr !== m.internal) {
        return NextResponse.redirect(new URL(`/tr${m.tr}`, request.url), 301);
      }
      if (cleanNoSlash === m.en && m.en !== m.internal) {
        return NextResponse.redirect(new URL(`/en${m.en}`, request.url), 301);
      }
    }
  }

  // 1.5 Canonical Redirect: If request is under /tr or /ar and hits an internal unlocalized route
  // (e.g. /tr/services/phone -> /tr/hizmetler/telefon, /tr/services/playstation-tamiri -> /tr/hizmetler/playstation-tamiri)
  const locPrefixMatch = pathname.match(/^\/(ar|tr)(\/.*)?$/);
  // Localized rewrites re-enter middleware with this next-intl locale header.
  // Redirecting their internal path back to the public path would loop forever.
  if (locPrefixMatch && request.headers.get('x-next-intl-locale') !== locPrefixMatch[1]) {
    const loc = locPrefixMatch[1] as 'ar' | 'tr';
    const sub = (locPrefixMatch[2] || '').replace(/\/+$/, '') || '/';
    
    let targetLocalizedPath: string | null = null;
    const foundMapping = ROUTE_MAPPINGS.find(m => m.internal === sub);
    if (foundMapping) {
      const targetSlug = loc === 'ar' ? foundMapping.ar : foundMapping.tr;
      if (targetSlug && targetSlug !== foundMapping.internal) {
        targetLocalizedPath = targetSlug;
      }
    } else {
      // Prefix match for dynamic routes (e.g. /services/playstation-tamiri -> /hizmetler/playstation-tamiri)
      for (const m of ROUTE_MAPPINGS) {
        if (sub.startsWith(`${m.internal}/`)) {
          const suffix = sub.slice(m.internal.length);
          const targetSlug = loc === 'ar' ? m.ar : m.tr;
          if (targetSlug && targetSlug !== m.internal) {
            targetLocalizedPath = `${targetSlug}${suffix}`;
            break;
          }
        }
      }
    }

    if (targetLocalizedPath) {
      const cleanUrl = new URL(`/${loc}${targetLocalizedPath}`, request.url);
      cleanUrl.search = request.nextUrl.search;
      return NextResponse.redirect(cleanUrl, 301);
    }
  }

  // 2. Check if the incoming request has a localized path (e.g. /ar/المنتجات, /tr/hakkimizda, /en/products)
  // and rewrite it internally to the corresponding Next.js page
  const resolved = resolveInternalRoute(pathname);
  if (resolved) {
    const url = request.nextUrl.clone();
    url.pathname = resolved.internalPath;
    const response = NextResponse.rewrite(url);
    response.headers.set('x-next-intl-locale', resolved.locale);
    return response;
  }

  // Redirect old portfolio paths to our-works for SEO and backward compatibility
  const portfolioMatch = pathname.match(/^\/(ar|en|tr)\/portfolio\/?$/);

  if (portfolioMatch) {
    const locale = portfolioMatch[1];

    return NextResponse.redirect(
      new URL(`/${locale}/our-works`, request.url),
      301
    );
  }

  if (pathname === '/portfolio' || pathname === '/portfolio/') {
    return NextResponse.redirect(
      new URL('/our-works', request.url),
      301
    );
  }

  // Manual device language detection only for the root path
  // and only if no locale cookie is set
  if (pathname === '/') {
    const localeCookie = request.cookies.get('NEXT_LOCALE')?.value;

    if (!localeCookie) {
      const acceptLang =
        request.headers.get('accept-language')?.toLowerCase() || '';

      const preferredLocales = acceptLang
        .split(',')
        .map((lang) => lang.split(';')[0].trim().substring(0, 2))
        .filter((lang) => ['tr', 'ar', 'en'].includes(lang));

      const detectedLocale = preferredLocales[0] || 'tr';

      return NextResponse.redirect(
        new URL(`/${detectedLocale}`, request.url)
      );
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|trpc|_next|_vercel|.*\\..*).*)'],
};
