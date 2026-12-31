import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { araliklar, kiyas, metinAralik, parcala, surumBak, urunMu } from '../src/surum';

const k = (a: string, b: string) => Math.sign(kiyas(parcala(a)!, parcala(b)!));
const bak = (surum: string, versions: any[], defaultStatus?: string, ad = 'FortiOS') => surumBak(ad, surum, [araliklar({ vendor: 'Fortinet', product: 'FortiOS', versions, defaultStatus })]).durum;
const E = 'etkileniyor', H = 'etkilenmiyor', B = 'belirsiz';

test('Sürüm sıralaması', () => {
  for (const [a, b] of [['7.4.3', '7.4.10'], ['1.9', '1.10'], ['1.2-rc1', '1.2'], ['8.0', '8.0 U3n'], ['8.0 U2', '8.0 U3'], ['v2.0', '2.0.1'], ['9.9p1', '9.9p2'], ['1.1.1a', '1.1.1b'], ['1.1.1', '1.1.1a'], ['1.0b2', '1.0'], ['1.0.0-beta', '1.0.0-rc1']]) assert.equal(k(a, b), -1, `${a} < ${b}`);
  for (const [a, b] of [['1.2', '1.2.0'], ['v1.2', '1.2'], ['1.2+build5', '1.2']]) assert.equal(k(a, b), 0);
  for (const x of ['all versions', '7 before update', '', 'abc123', '1.x']) assert.equal(parcala(x), null, x);
});
test('Aralığın içi, sınırı, dışı', () => {
  const v = [{ status: 'affected', version: '7.4.0', lessThanOrEqual: '7.4.3' }, { status: 'affected', version: '7.2.0', lessThan: '7.2.8' }];
  assert.deepEqual(['7.4.3', '7.4.0', '7.4.4', '7.2.7', '7.2.8', '7.0.1'].map((x) => bak(x, v, 'unaffected')), [E, E, H, E, H, H]);
  // Kayıt aralık dışını tanımlamıyorsa eski dal için güvence verilmez.
  assert.deepEqual(['7.4.4', '7.0.1', '7.3.0'].map((x) => bak(x, v)), [H, B, B]);
});
test('Düzeltilen sürüm, kullanılandan büyük en yakın sürümdür', () => {
  const l = [araliklar({ product: 'Xen', defaultStatus: 'unaffected', versions: [{ status: 'affected', version: '1.0', lessThan: '1.5' }, { status: 'affected', version: '2.0', lessThan: '2.3' }] })];
  assert.deepEqual(surumBak('Xen', '1.2', l), { durum: E, duzeltilen: '1.5' });
});
test('Okunamayan aralık asla "etkilenmiyor" üretmez', () => {
  assert.equal(bak('9.0', [{ status: 'affected', version: 'all versions prior to June' }], 'unaffected'), B);
  assert.equal(bak('9.0', [{ status: 'affected', version: '1.0', lessThan: 'patch 5' }], 'unaffected'), B);
  assert.equal(bak('9.0', [], 'unaffected'), B);
  assert.equal(bak('9.0', [{ status: 'affected', version: 'abc', versionType: 'git' }], 'unaffected'), B);
  assert.equal(bak('surum', [{ status: 'affected', version: '1.0' }], 'unaffected'), B);
});
test('Çekirdek biçimi: varsayılan etkilenen, dallar etkilenmeyen', () => {
  const v = [{ status: 'affected', version: '5.10' }, { status: 'unaffected', version: '0', lessThan: '5.10' }, { status: 'unaffected', version: '6.1.55', lessThanOrEqual: '6.1.*' }, { status: 'unaffected', version: '6.6', lessThanOrEqual: '*' }];
  assert.deepEqual(['5.4', '5.15.3', '6.1.54', '6.1.55', '6.1.90', '6.2', '6.6.1'].map((x) => bak(x, v, 'affected')), [H, E, E, H, H, E, H]);
});
test('Joker, tek metin ve çelişkili dallar', () => {
  assert.deepEqual(['5.7', '6.0'].map((x) => bak(x, [{ status: 'affected', version: '5.x' }], 'unaffected')), [E, H]);
  assert.deepEqual(metinAralik('>= 9.2.0, < 15.0.14'), ['9.2.0', '15.0.14', '']);
  assert.deepEqual(['9.1', '10', '15.0.14'].map((x) => bak(x, [{ status: 'affected', version: '>= 9.2.0, < 15.0.14' }], 'unaffected')), [H, E, H]);
  const l = JSON.parse(readFileSync('test/ornek/cve.json', 'utf8')).containers.cna.affected.map(araliklar);
  assert.deepEqual(['24.0.1', '25.0.14', '25.0.15', '26.0.7', '26.0.8'].map((x) => surumBak('PaperCut MF', x, l).durum), [E, E, B, E, H]);
});
test('Üreticilerin hatalı veya alışılmadık yazımları', () => {
  const v = [{ status: 'affected', version: '154.0.8037.57', lessThan: '154.0.8037.57' }];
  assert.deepEqual(['140.0.1', '154.0.8037.57', '155.0.1.1'].map((x) => bak(x, v)), [E, H, H]);
  assert.deepEqual(['14.7.0', '14.9'].map((x) => bak(x, [{ status: 'affected', version: '14.7.0', lessThanOrEqual: '14.6.3' }], 'unaffected')), [E, B]);
});
test('Ürün adı birebir eşleşir', () => {
  const x = { s: 'Fortinet', u: 'FortiOS', v: '?' as const, a: [] };
  assert.ok(urunMu('fortios', x) && urunMu('Fortinet FortiOS', x));
  assert.ok(!urunMu('Fortinet', x));
  assert.ok(!urunMu('react', { ...x, s: '', u: 'React Router' }));
  assert.ok(urunMu('js yaml', { ...x, s: 'nodeca', u: 'js-yaml' }));
});
