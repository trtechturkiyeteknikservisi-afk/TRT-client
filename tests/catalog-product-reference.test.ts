import test from 'node:test';
import assert from 'node:assert/strict';
import { productReference, matchesProductSearch } from '../lib/product-reference';

test('public references use stable database IDs, including localized digits and large string IDs', () => {
  for (const value of [123, '123', 'db-123', '٠١٢٣', '۰۱۲۳']) assert.equal(productReference(value), '123');
  assert.equal(productReference('9007199254740993'), '9007199254740993');
  for (const value of [undefined, null, '', 0, -1, 'iphone-123', '12.3']) assert.equal(productReference(value), '');
});

test('copied product references search exactly, rather than matching another ID or model number', () => {
  for (const query of ['#123', ' # 123 ', 'db-123', 'ID: 123', '#١٢٣', '#۱۲۳']) {
    assert.equal(matchesProductSearch(123, query, []), true);
    assert.equal(matchesProductSearch(1234, query, ['iPhone 123']), false);
    assert.equal(matchesProductSearch(3123, query, ['123']), false);
  }
  assert.equal(matchesProductSearch(123, '123', []), true);
  assert.equal(matchesProductSearch(123, '١٢٣', []), true);
  assert.equal(matchesProductSearch(123, '#999', ['999']), false);
  assert.equal(matchesProductSearch(undefined, '0', []), false);
});

test('ID support retains existing model, brand and localized text search', () => {
  assert.equal(matchesProductSearch(9, 'iPhone 13', ['iPhone 13 Pro', 'Apple']), true);
  assert.equal(matchesProductSearch(9, '13', ['iPhone 13 Pro']), true);
  assert.equal(matchesProductSearch(9, ' APPLE ', ['Apple']), true);
  assert.equal(matchesProductSearch(9, 'شاشة', ['شاشة سامسونج', undefined]), true);
  assert.equal(matchesProductSearch(9, 'battery', [null, undefined, 'Screen']), false);
  assert.equal(matchesProductSearch(9, '', []), true);
});
