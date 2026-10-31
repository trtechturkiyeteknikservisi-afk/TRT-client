import test from 'node:test';
import assert from 'node:assert/strict';
import { cartTotalInCurrency, convertAmount, displayCurrency, getExchangeRates, normalizeCurrency, resolveCurrency } from '../lib/currency';
import { mapPricingProduct } from '../lib/catalog-products';
import { defaultProductCurrency, manualCurrencies, visitorCurrencyChoiceEnabled, allowedCurrencyPreference, countryCurrencyOverrides } from '../lib/currency';
import { matchesPart, catalogFilterOptions } from '../lib/catalog-filters';

const rates = { usdTryRate: 40, trySypRate: 300, usdSypRate: 12000 };

test('USD catalog amounts retain their currency and convert once for every display currency', () => {
  const product = mapPricingProduct({ id: 1, base_price: '100.25', max_price: '120.5', currency: 'USD', item_type: 'cihaz' }, 'tr');
  assert.equal(product.price, 100.25);
  assert.equal(product.currency, 'USD');
  assert.equal(convertAmount(product.price, product.currency, 'USD', rates), 100.25);
  assert.equal(convertAmount(product.price, product.currency, 'TRY', rates), 4010);
  assert.equal(convertAmount(product.price, product.currency, 'SYP', rates), 1203000);
  assert.equal(convertAmount(product.max_price!, product.currency, 'TRY', rates), 4820);
  assert.equal(convertAmount(product.price, product.currency, 'TRY', { ...rates, usdTryRate: 42 }), 4210.5);
});

test('legacy TRY symbols and currency-free saved carts still represent Turkish lira', () => {
  for (const currency of ['₺', 'TL', 'TRY', '', undefined]) {
    assert.equal(normalizeCurrency(currency), 'TRY');
    assert.equal(convertAmount(400, currency, 'USD', rates), 10);
  }
  assert.equal(normalizeCurrency('$'), 'USD');
  assert.equal(normalizeCurrency('ل.س'), 'SYP');
  assert.equal(convertAmount(12000, 'SYP', 'USD', rates), 1);
  assert.equal(convertAmount(12000, 'SYP', 'TRY', rates), 40);
  assert.equal(convertAmount(0, 'USD', 'TRY', rates), 0);
  assert.equal(convertAmount(NaN, 'USD', 'TRY', rates), 0);
});

test('mixed-currency carts sum each line in the displayed currency and track rate changes', () => {
  const cart = [{ price: 100, currency: 'USD', quantity: 2 }, { price: 400, quantity: 1 }];
  assert.equal(cartTotalInCurrency(cart, 'TRY', rates), 8400);
  assert.equal(cartTotalInCurrency(cart, 'USD', rates), 210);
  assert.equal(cartTotalInCurrency(cart, 'SYP', rates), 2520000);
  assert.equal(cartTotalInCurrency(cart, 'TRY', { ...rates, usdTryRate: 42 }), 8800);
});

test('the optional legacy language mode retains its previous default-currency behavior', () => {
  assert.equal(displayCurrency('ar', 'TRY'), 'TRY');
  assert.equal(displayCurrency('ar', 'TRY', 'USD'), 'USD');
  assert.equal(displayCurrency('ar', 'TRY', 'SYP'), 'SYP');
  assert.equal(displayCurrency('tr', 'SYP', 'USD'), 'TRY');
  assert.equal(displayCurrency('en', 'SYP', 'TRY'), 'USD');
  assert.equal(displayCurrency('ar', 'invalid', 'invalid'), 'SYP');
  const fallback = getExchangeRates({ exchange_rate_usd_try: 'Infinity', exchange_rate_try_syp: '-1' });
  assert.ok(Object.values(fallback).every(value => Number.isFinite(value) && value > 0));
});

test('country mode uses TRY in Turkey and USD abroad in every language, with configurable Syria currency', () => {
  for (const locale of ['ar', 'en', 'tr']) {
    assert.equal(resolveCurrency(locale, {}, 'TR'), 'TRY');
    assert.equal(resolveCurrency(locale, {}, 'SY'), 'USD');
    assert.equal(resolveCurrency(locale, {}, 'DE'), 'USD');
    assert.equal(resolveCurrency(locale, {}, null), 'USD');
    assert.equal(resolveCurrency(locale, { syria_currency: 'SYP' }, 'SY'), 'SYP');
    assert.equal(resolveCurrency(locale, { syria_currency: 'SYP' }, 'TR'), 'TRY');
    assert.equal(resolveCurrency(locale, {}, 'TR', 'USD'), 'USD');
    assert.equal(resolveCurrency(locale, {}, 'US', 'TRY'), 'TRY');
    assert.equal(resolveCurrency(locale, {}, 'TR', 'auto'), 'TRY');
  }
  assert.equal(resolveCurrency('ar', { currency_display_mode: 'language', arabic_currency: 'SYP' }, 'TR'), 'SYP');
  assert.equal(resolveCurrency('en', { currency_display_mode: 'language' }, 'TR'), 'USD');
});

test('currency customization keeps current defaults and changes only the configured country', () => {
  assert.equal(defaultProductCurrency({}), 'USD');
  assert.equal(defaultProductCurrency({ default_product_currency: 'TRY' }), 'TRY');
  assert.equal(defaultProductCurrency({ default_product_currency: 'invalid' }), 'USD');
  assert.deepEqual(manualCurrencies({}), ['USD', 'TRY', 'SYP']);
  assert.equal(visitorCurrencyChoiceEnabled({}), true);
  const settings = { default_product_currency: 'SYP', turkey_currency: 'USD',
    currency_country_overrides: JSON.stringify({ SA: 'TRY', EG: 'SYP' }) };
  for (const locale of ['ar', 'en', 'tr']) {
    assert.equal(resolveCurrency(locale, settings, 'TR'), 'USD');
    assert.equal(resolveCurrency(locale, settings, 'SA'), 'TRY');
    assert.equal(resolveCurrency(locale, settings, 'EG'), 'SYP');
    assert.equal(resolveCurrency(locale, settings, 'DE'), 'USD');
    assert.equal(resolveCurrency(locale, settings, null), 'USD');
    assert.equal(resolveCurrency(locale, settings, 'SY'), 'USD');
    assert.equal(resolveCurrency(locale, settings, 'SA', 'USD'), 'USD');
  }
  assert.deepEqual(countryCurrencyOverrides('malformed'), {});
  assert.deepEqual(countryCurrencyOverrides({ SA: 'USD', XX: 'EUR' }), { SA: 'USD' });
});

test('admin visitor-choice controls ignore disallowed saved choices in automatic and fixed modes', () => {
  const disabled = { currency_selector_enabled: 'false', currency_country_overrides: '{"SA":"TRY"}' };
  assert.equal(resolveCurrency('ar', disabled, 'SA', 'USD'), 'TRY');
  assert.equal(allowedCurrencyPreference(disabled, 'USD'), undefined);
  const restricted = { manual_display_currencies: '["USD","TRY"]', syria_currency: 'USD' };
  assert.equal(resolveCurrency('ar', restricted, 'SY', 'SYP'), 'USD');
  assert.equal(resolveCurrency('ar', restricted, 'SY', 'TRY'), 'TRY');
  assert.deepEqual(manualCurrencies({ manual_display_currencies: '[]' }), ['USD', 'TRY', 'SYP']);
  const fixed = { currency_display_mode: 'fixed', fixed_display_currency: 'TRY', currency_selector_enabled: 'false' };
  for (const country of ['TR', 'SY', 'DE', null]) {
    assert.equal(resolveCurrency('ar', fixed, country, 'USD'), 'TRY');
  }
  assert.equal(resolveCurrency('en', { ...fixed, currency_selector_enabled: 'true' }, 'SY', 'USD'), 'USD');
  assert.equal(resolveCurrency('ar', { currency_display_mode: 'language', arabic_currency: 'TRY', ...restricted }, 'SY', 'SYP'), 'TRY');
});

test('changing defaults and visitor display rules never changes an existing product amount or source currency', () => {
  const saved = { id: 1, base_price: 100, max_price: 120, currency: 'USD' };
  const settings = { default_product_currency: 'SYP', currency_display_mode: 'fixed', fixed_display_currency: 'TRY' };
  const product = mapPricingProduct(saved, 'ar');
  assert.equal(defaultProductCurrency(settings), 'SYP');
  const target = resolveCurrency('ar', settings, 'SY');
  assert.equal(convertAmount(product.price, product.currency, target, rates), 4000);
  assert.equal(product.price, 100);
  assert.equal(product.currency, 'USD');
  assert.equal(saved.base_price, 100);
});

test('catalog metadata controls part filters, and devices never inherit the screen default', () => {
  const wheel = mapPricingProduct({ id: 1, item_type: 'yedek_parca', part_type: 'ekran', catalog_part_type: 'tekerlek' }, 'ar');
  const device = mapPricingProduct({ id: 2, item_type: 'cihaz', part_type: 'ekran', catalog_part_type: '', service_slug: 'ekran' }, 'ar');
  const brush = mapPricingProduct({ id: 3, item_type: 'yedek_parca', catalog_part_type: 'yan_firca' }, 'ar');
  assert.equal(matchesPart(wheel, 'ekran'), false);
  assert.equal(matchesPart(wheel, 'tekerlek'), true);
  assert.equal(matchesPart(device, 'ekran'), false);
  assert.equal(matchesPart(brush, 'yan_firca'), true);
  assert.equal(matchesPart(wheel, 'yan_firca'), false);
  assert.deepEqual(catalogFilterOptions([wheel, device, brush], 'all', 'all', 'all').parts.map(part => part.id), ['tekerlek', 'yan_firca']);
});
