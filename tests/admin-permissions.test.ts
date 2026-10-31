import test from 'node:test';
import assert from 'node:assert/strict';
import { adminLandingPath, adminPermissionForPath, hasAdminPermission } from '../lib/admin-permissions';

test('product employees can enter products without inheriting site settings or employee access', () => {
  const editor = { role: 'employee', permissions: ['MANAGE_PRODUCTS'] };
  assert.equal(hasAdminPermission(editor, 'MANAGE_PRODUCTS'), true);
  assert.equal(hasAdminPermission(editor, 'MANAGE_SETTINGS'), false);
  assert.equal(hasAdminPermission(editor, 'MANAGE_USERS'), false);
  assert.equal(hasAdminPermission(editor, 'VIEW_ANALYTICS'), false);
  assert.equal(adminLandingPath(editor), '/trt-secure-panel-2026/pricing');
  assert.equal(adminPermissionForPath('/trt-secure-panel-2026/pricing'), 'MANAGE_PRODUCTS');
  for (const page of ['analytics', 'contacts', 'blogs', 'reviews', 'faqs', 'portfolio', 'banners',
    'verification', 'services', 'service-areas', 'policy-terms', 'settings', 'employees']) {
    const permission = adminPermissionForPath('/trt-secure-panel-2026/' + page);
    assert.ok(permission);
    assert.equal(hasAdminPermission(editor, permission!), false, page + ' stays hidden and locked');
  }
  assert.equal(adminPermissionForPath('/trt-secure-panel-2026/unknown'), null);
  assert.equal(hasAdminPermission({ permissions: ['MANAGE_SETTINGS'] }, 'MANAGE_PRODUCTS'), true);
  assert.equal(adminLandingPath({ role: 'admin' }), '/trt-secure-panel-2026/analytics');
  assert.equal(hasAdminPermission({ permissions: ['*'] }, 'MANAGE_PRODUCTS'), true);
  assert.equal(adminLandingPath({ permissions: [] }), null);
  assert.equal(hasAdminPermission(null, 'MANAGE_PRODUCTS'), false);
});
