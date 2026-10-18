import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import middleware from '../middleware';

test('Arabic catalog bookmarks rewrite without a circular redirect and preserve active filters', () => {
  const query = '?brand=Samsung&part=batarya&model=Galaxy+A20';
  const canonical = 'http://localhost:3002/ar/' + encodeURIComponent('المنتجات');
  const first = middleware(new NextRequest(canonical + query));
  assert.equal(first.status, 200);
  const internal = first.headers.get('x-middleware-rewrite')!;
  assert.ok(internal.includes('/ar/urunler'));
  assert.equal(new URL(internal).searchParams.get('model'), 'Galaxy A20');
  const reentry = middleware(new NextRequest(internal, { headers: { 'x-next-intl-locale': 'ar' } }));
  assert.notEqual(reentry.status, 301);
  assert.equal(reentry.headers.get('location'), null);
  const oldLink = middleware(new NextRequest('http://localhost:3002/ar/urunler' + query));
  assert.equal(oldLink.status, 301);
  assert.equal(new URL(oldLink.headers.get('location')!).searchParams.get('brand'), 'Samsung');
});
