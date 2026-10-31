import test from 'node:test';
import assert from 'node:assert/strict';
import type { StoreProduct } from '../lib/store-data';
import { catalogFilterOptions, matchesBrand, matchesCategory, matchesModel, matchesPart } from '../lib/catalog-filters';
import { mapPricingProduct } from '../lib/catalog-products';

const products = [
  { id: '1', brand: 'Samsung', category: 'telefon', part_type: 'batarya', compatible_models: ['Galaxy A20'] },
  { id: '2', brand: 'Samsung', category: 'phone', part_type: 'batarya', compatible_models: ['Galaxy A20s'] },
  { id: '3', brand: 'Samsung', category: 'telefon', part_type: 'ekran', compatible_models: ['Galaxy A20'] },
  { id: '4', brand: 'Apple', category: 'telefon', part_type: 'batarya', compatible_models: ['iPhone 13'] },
  { id: '5', brand: 'Viomi', category: 'robot', part_type: 'batarya', compatible_models: ['V5 Pro'] },
  { id: '6', brand: 'samsung', category: 'telefon', part_type: 'batarya', compatible_models: ['Galaxy A20', 'Galaxy A20'] },
].map(product => ({ ...product, item_type: 'yedek_parca' })) as StoreProduct[];

test('brand, part and exact model filtering finds A20 batteries without A20s or Apple products', () => {
  const result = products.filter(product => matchesCategory(product, 'telefon') && matchesBrand(product, 'Samsung') &&
    matchesPart(product, 'batarya') && matchesModel(product, 'Galaxy A20'));
  assert.deepEqual(result.map(product => product.id), ['1', '6']);
  assert.equal(matchesModel(products[1], 'Galaxy A20'), false);
  assert.equal(matchesModel(products[0], ' galaxy a20 '), true);
});

test('model options depend on category, brand and part and deduplicate case and repeated compatibility', () => {
  const filters = catalogFilterOptions(products, 'telefon', 'batarya', 'Samsung');
  assert.deepEqual(filters.models.map(option => [option.label, option.count]), [['Galaxy A20', 2], ['Galaxy A20s', 1]]);
  assert.deepEqual(filters.brands.map(option => option.label), ['Apple', 'Samsung']);
  assert.deepEqual(filters.parts.map(option => option.label), ['batarya', 'ekran']);
  assert.deepEqual(catalogFilterOptions(products, 'robot', 'batarya', 'Viomi').models.map(option => option.label), ['V5 Pro']);
  assert.deepEqual(catalogFilterOptions(products, 'telefon', 'ekran', 'Samsung').models.map(option => option.label), ['Galaxy A20']);
});

test('clearing selections restores the category scope and supports thousands of items', () => {
  const many = Array.from({ length: 5000 }, (_, index) => ({ ...products[index % products.length], id: String(index) }));
  const filters = catalogFilterOptions(many, 'yedek_parca', 'all', 'all');
  assert.equal(filters.brands.length, 3);
  assert.equal(filters.models.length, 4);
  assert.ok(many.every(product => matchesPart(product, 'all') && matchesModel(product, 'all')));
  assert.equal(matchesCategory(products[4], 'telefon'), false);
});

test('reported phone screen bookmark excludes the iPhone battery, used phone and laptop screen', () => {
  const fixtures = [
    { id: 11, model_name: 'iPhone 11 ekran', device_type: 'phone', item_type: 'yedek_parca', part_type: 'ekran', catalog_part_type: 'ekran' },
    { id: 12, model_name: 'iPhone 12 ekran', device_type: 'telefon', item_type: 'yedek_parca', part_type: 'ekran', catalog_part_type: 'ekran' },
    { id: 14, model_name: 'iPhone 14 Pro Max Batarya', device_type: 'phone', item_type: 'yedek_parca', part_type: 'ekran', catalog_part_type: 'batarya' },
    { id: 10, model_name: 'iPhone X ikinci el', device_type: 'phone', item_type: 'cihaz', part_type: 'ekran', catalog_part_type: '' },
    { id: 20, model_name: 'Lenovo IdeaPad LCD ekran', device_type: 'computer', item_type: 'yedek_parca', part_type: 'ekran', catalog_part_type: 'ekran' },
  ].map(item => mapPricingProduct({ ...item, brand: item.id === 20 ? 'Lenovo' : 'Apple' }, 'tr'));
  const select = (category: string, part: string) => fixtures.filter(item => matchesCategory(item, category) && matchesPart(item, part)).map(item => item.id);
  assert.deepEqual(select('telefon', 'ekran'), ['db-11', 'db-12']);
  assert.deepEqual(select('phone', 'batarya'), ['db-14']);
  assert.deepEqual(select('laptop', 'ekran'), ['db-20']);
  assert.deepEqual(select('yedek_parca', 'all'), ['db-11', 'db-12', 'db-14', 'db-20']);
  assert.equal(matchesCategory({ ...fixtures[3], category: 'yedek_parca' }, 'yedek_parca'), false,
    'a full device must not enter spare parts even if its category was entered incorrectly');
  assert.equal(matchesCategory({ ...fixtures[3], category: 'yedek_parca', item_type: 'servis' }, 'yedek_parca'), false);
  assert.deepEqual(catalogFilterOptions(fixtures, 'telefon', 'ekran', 'all').parts.map(option => [option.id, option.count]), [['batarya', 1], ['ekran', 2]]);
});
