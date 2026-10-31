import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { ServiceAreasDirectory } from '../components/service-areas-directory';
import { areaText, visibleAreaGroups, serviceAreasSchema, type ServiceAreasContent } from '../lib/service-areas';
import { getLocalizedUrl, resolveInternalRoute } from '../lib/localized-routes';

const name = (tr: string, ar = tr) => ({ tr, ar, en: tr });
const content: ServiceAreasContent = {
  title: name('Hizmet Bölgelerimiz'), intro: name('Türkiye geneli servis'), countLabel: name('Cihaz'), faqTitle: name('Sorular'), servicesTitle: name('Hizmetler'),
  groups: [{ id: 'marmara', name: name('Marmara'), note: name(''), visible: true }],
  provinces: [
    { id: 'istanbul', groupId: 'marmara', name: name('İstanbul', 'إسطنبول'), note: name(''), count: null, visible: true, districts: [], districtsPublished: false },
    { id: 'bursa', groupId: 'marmara', name: name('Bursa', 'بورصا'), note: name(''), count: 37, visible: true, districts: [name('Nilüfer', 'نيلوفر')], districtsPublished: true },
    { id: 'draft', groupId: 'marmara', name: name('Secret draft'), note: name(''), count: 999, visible: false, districts: [], districtsPublished: false },
  ], faqs: [], local: { visible: false, provinceId: '', title: name(''), description: name('') },
};
test('initial HTML includes names and published districts before JavaScript, without fabricated counters or links per province', () => {
  const html = renderToStaticMarkup(<ServiceAreasDirectory content={content} locale="ar" />);
  for (const label of ['إسطنبول','İstanbul','بورصا','نيلوفر']) assert.ok(html.includes(label), label);
  assert.equal(html.includes('Secret draft'), false);
  assert.equal(html.includes('999'), false);
  assert.equal(html.includes('<a '), false);
  assert.ok(html.includes('type="search"'));
});
test('province and district search supports Arabic and Turkish with accent-insensitive matching and no draft leakage', () => {
  for (const query of ['istanbul', 'İstanbul', 'اسطنبول', 'إسطنبول']) assert.deepEqual(visibleAreaGroups(content, query)[0].provinces.map(province => province.id), ['istanbul']);
  for (const query of ['nilufer', 'نيلوفر']) assert.deepEqual(visibleAreaGroups(content, query)[0].provinces.map(province => province.id), ['bursa']);
  assert.equal(visibleAreaGroups(content, 'Secret').length, 0);
  assert.equal(visibleAreaGroups(content, 'missing').length, 0);
  assert.equal(areaText(name('Bursa', ''), 'ar'), 'Bursa');
  const draft = structuredClone(content); draft.provinces[1].districtsPublished = false;
  assert.equal(visibleAreaGroups(draft, 'Nilüfer').length, 0);
});
test('schema areas match the published directory and localized routes resolve to one page', () => {
  const schema = serviceAreasSchema(content, 'ar', 'https://www.trtservis.com/ar/مناطق-الخدمة');
  assert.equal(schema['@type'], 'Service');
  assert.deepEqual(schema.areaServed.map(area => area.name), ['İstanbul','Bursa']);
  assert.deepEqual(schema.areaServed[1].containsPlace?.map(area => area.name), ['Nilüfer']);
  for (const locale of ['ar','tr','en']) {
    const path = getLocalizedUrl('/service-areas', locale);
    assert.equal(resolveInternalRoute(path)?.internalPath || path, `/${locale}/service-areas`);
  }
});
test('districts after the eighth name are present in initial HTML and use disclosure rather than JavaScript loading', () => {
  const large=structuredClone(content);
  large.provinces[1].districts=Array.from({length:17},(_,index)=>name(`District ${index+1}`,`منطقة ${index+1}`));
  const html=renderToStaticMarkup(<ServiceAreasDirectory content={large} locale="ar"/>);
  for(let index=1;index<=17;index++)assert.ok(html.includes(`منطقة ${index}`));
  assert.ok(html.includes('hidden=""'));
  assert.ok(html.includes('aria-expanded="false"'));
  assert.equal(serviceAreasSchema(large,'ar','https://example.com/areas').areaServed[1].containsPlace?.length,17);
});
