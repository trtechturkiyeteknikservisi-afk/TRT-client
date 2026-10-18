import test from 'node:test';
import assert from 'node:assert/strict';
import type { StoreProduct } from '../lib/store-data';
import { catalogFilterOptions, matchesBrand, matchesCategory, matchesModel, matchesPart } from '../lib/catalog-filters';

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
