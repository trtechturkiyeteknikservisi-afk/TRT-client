import test from 'node:test';
import assert from 'node:assert/strict';
import { pageTitle, SITE_NAME } from '../lib/site-metadata';
import { serviceLinks } from '../lib/public-services';
import { brandFromPath, brandSlug, catalogUrl } from '../lib/catalog-urls';
import { resolveInternalRoute } from '../lib/localized-routes';

test('public titles preserve page subjects and use the requested brand once', () => {
  for (const old of ['Telefon Tamiri | TRT Teknik Servis', 'Telefon Tamiri | TR TECH', 'Telefon Tamiri | TRT']) {
    assert.equal(pageTitle(old), `Telefon Tamiri | ${SITE_NAME}`);
  }
  assert.equal(pageTitle('TR TECH | Türkiye Profesyonel Teknik Servis'), `Türkiye Profesyonel Teknik Servis | ${SITE_NAME}`);
  assert.equal(pageTitle(SITE_NAME), SITE_NAME);
});

test('new services produce localized crawlable detail links, including custom slugs', () => {
  const services = [
    { slug: 'phone', title: 'Telefon Tamiri' },
    { slug: 'playstation-tamiri', title: 'PlayStation Tamiri', link: 'https://wa.me/123' },
    { slug: 'phone', title: 'Duplicate' },
    { slug: '', title: 'Unpublished' },
    { slug: '../bad', title: 'Invalid' },
  ];
  assert.deepEqual(serviceLinks(services, 'tr'), [
    { name: 'Telefon Tamiri', href: '/hizmetler/telefon' },
    { name: 'PlayStation Tamiri', href: '/hizmetler/playstation-tamiri' },
  ]);
  assert.equal(serviceLinks(services, 'ar')[1].href, '/خدماتنا/playstation-tamiri');
  assert.deepEqual(serviceLinks([], 'tr'), []);
});

test('brand landing URLs preserve active filters and work in all localized routes', () => {
  for (const locale of ['ar', 'en', 'tr']) {
    const query = new URLSearchParams({ brand: 'Xiaomi', category: 'telefon', part: 'ekran', model: 'Mi 11', q: 'test' });
    const url = catalogUrl(locale, query);
    const parsed = new URL(url, 'https://example.com');
    assert.equal(brandFromPath(parsed.pathname), 'xiaomi');
    assert.equal(parsed.searchParams.has('brand'), false);
    for (const key of ['category', 'part', 'model', 'q']) assert.equal(parsed.searchParams.get(key), query.get(key));
    const internal = resolveInternalRoute(parsed.pathname)?.internalPath || parsed.pathname;
    assert.equal(internal, `/${locale}/urunler/marka/xiaomi`);
    assert.equal(query.get('brand'), 'Xiaomi');
  }
  assert.equal(brandSlug('İŞTE Marka'), 'iste-marka');
  assert.equal(catalogUrl('tr', new URLSearchParams({ part: 'batarya' })), '/tr/urunler?part=batarya');
  assert.equal(brandFromPath('/tr/urunler'), null);
});
