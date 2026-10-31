import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import middleware from '../middleware';

test('historical catalog aliases preserve product and filter bookmarks without displaying the retired catalog', () => {
  for (const [legacy, expected] of [
    ['/tr/tamir-fiyatlari?brand=Apple&part=ekran', '/tr/urunler/marka/apple?part=ekran'],
    ['/en/pricing/product/iphone-123', '/en/products/product/iphone-123'],
    ['/ar/اسعار-الصيانة/telefon?model=Galaxy+A20', '/ar/المنتجات/telefon?model=Galaxy+A20'],
  ]) {
    const response = middleware(new NextRequest(new URL(legacy, 'http://localhost')));
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), new URL(expected, 'http://localhost').href);
  }
});

test('Arabic catalog bookmarks rewrite without a circular redirect and preserve active filters', () => {
  const query = '?brand=Samsung&part=batarya&model=Galaxy+A20';
  const canonical = 'http://localhost:3002/ar/' + encodeURIComponent('المنتجات');
  const legacy = middleware(new NextRequest(canonical + query));
  assert.equal(legacy.status, 308);
  const landing = new URL(legacy.headers.get('location')!);
  assert.ok(decodeURIComponent(landing.pathname).endsWith('/المنتجات/marka/samsung'));
  assert.equal(landing.searchParams.get('brand'), null);
  assert.equal(landing.searchParams.get('part'), 'batarya');
  assert.equal(landing.searchParams.get('model'), 'Galaxy A20');
  const first = middleware(new NextRequest(landing));
  assert.equal(first.status, 200);
  const internal = first.headers.get('x-middleware-rewrite')!;
  assert.ok(internal.includes('/ar/urunler'));
  assert.equal(new URL(internal).searchParams.get('model'), 'Galaxy A20');
  const reentry = middleware(new NextRequest(internal, { headers: { 'x-next-intl-locale': 'ar' } }));
  assert.notEqual(reentry.status, 301);
  assert.equal(reentry.headers.get('location'), null);
  const oldLink = middleware(new NextRequest('http://localhost:3002/ar/urunler' + query));
  assert.equal(oldLink.status, 308);
  assert.equal(oldLink.headers.get('location'), landing.toString());
});
