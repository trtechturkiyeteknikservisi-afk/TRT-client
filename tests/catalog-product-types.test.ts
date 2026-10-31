import test from 'node:test';
import assert from 'node:assert/strict';
import { isProductType, isStorefrontProduct } from '../lib/product-types';

test('the product form supports devices, spare parts and accessories only', () => {
  for (const value of ['cihaz', 'yedek_parca', 'aksesuar']) assert.equal(isProductType(value), true);
  for (const value of ['servis', 'service', 'repair', 'maintenance', '', null]) assert.equal(isProductType(value), false);
});

test('historical non-product entries stay outside the storefront without changing stored records', () => {
  const records = [{ id: 1, item_type: 'cihaz' }, { id: 2, item_type: 'yedek_parca' },
    { id: 3, item_type: 'servis' }, { id: 4, item_type: ' Service ' }, { id: 5, item_type: 'aksesuar' }, { id: 6, item_type: null }];
  assert.deepEqual(records.filter(isStorefrontProduct).map(item => item.id), [1, 2, 5, 6]);
  assert.equal(records.length, 6);
  assert.equal(records[2].item_type, 'servis');
});
