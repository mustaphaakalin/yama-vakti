import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Akis, Bildirim, Ozet } from '../src/tur';
import { bitenGun, gunOzeti } from '../src/ozet';
import { gunIleti, iletiler, ozetIleti } from '../toplayici/ileti';

const o = (x: Partial<Ozet>): Ozet => ({ id: 'CVE-2026-1', baslik: 'A <script> & b', urun: 'PaperCut', tarih: '2026-12-30', oncelik: 'hemen', nedenler: ['kev'], roller: [], kaynaklar: ['kev'], cvss: 9.8, son: '2027-01-02', ...x });
const akis = (kayitlar: Ozet[]): Akis => ({ surum: 1, uretim: '', kaynaklar: [], kayitlar });
const sgb: Bildirim = { kaynak: 'sgb', no: 'TR-26-1', baslik: 'X', tarih: '2026-12-30', url: 'https://siberguvenlik.gov.tr/a', cve: [], cozum: 'x'.repeat(9000) };

test('Aynı ürün tek iletide, yalnızca "hemen", kaçışlı ve sınır içinde', () => {
  const l = iletiler(akis([o({}), o({ id: 'CVE-2026-2' }), o({ id: 'CVE-2026-3', oncelik: 'hafta' })]), [sgb], new Set(), 'tr');
  assert.equal(l.length, 2);
  assert.deepEqual(l[0].anahtarlar, ['CVE-2026-1', 'CVE-2026-2']);
  assert.ok(l[0].yazi.includes('A &lt;script&gt; &amp; b') && l[0].yazi.includes('CVSS 9,8') && l[0].yazi.includes('2 Oca 2027'));
  assert.ok(l.every((x) => x.yazi.length < 4096));
});
test('Gönderilen yinelenmez, SGB İngilizce kanala gitmez, kötü bağlantı düz yazı olur', () => {
  assert.equal(iletiler(akis([o({})]), [sgb], new Set(['CVE-2026-1', 'TR-26-1']), 'tr').length, 0);
  assert.equal(iletiler(akis([]), [sgb], new Set(), 'en').length, 0);
  assert.ok(!iletiler(akis([]), [{ ...sgb, url: 'javascript:alert(1)' }], new Set(), 'tr')[0].yazi.includes('href'));
});
test('Haftalık özet iletisi sınır içinde ve kaçışlı', () => {
  const l = [...Array(40)].map((_, i) => o({ id: `CVE-2026-${1000 + i}`, urun: `A<b>${'x'.repeat(200)}`, tarih: '2026-12-30', son: '2027-01-05' }));
  const x = ozetIleti(akis(l), '2027-01-03', 'tr');
  assert.deepEqual(x.anahtarlar, ['hafta-2027-01-03']);
  assert.ok(x.yazi.length < 4096 && x.yazi.includes('A&lt;b&gt;') && x.yazi.includes('ve 33 kayıt daha'));
});
test('SGB iletisi CVE, puan ve site bağlantısı taşır; listede olmayan kayda bağlantı vermez', () => {
  const b = { ...sgb, cozum: undefined, cve: ['CVE-2026-1', 'CVE-2026-9'] };
  const y = iletiler(akis([o({ oncelik: 'planla', cvss: 7.5 })]), [b], new Set(), 'tr')[0].yazi;
  assert.ok(y.includes('CVSS 7,5 (yüksek)') && y.includes('https://yamavakti.com/#CVE-2026-1"') && y.includes('CVE-2026-9'));
  assert.ok(!iletiler(akis([]), [b], new Set(), 'tr')[0].yazi.includes('yamavakti.com'));
});
test('Günlük özet: 20:00 sınırı, gece gelen kayıt ertesi akşama sayılır, ikinci kez sayılmaz', () => {
  assert.equal(bitenGun(new Date('2027-01-02T16:59:00Z')), null);
  assert.equal(bitenGun(new Date('2027-01-02T17:00:00Z')), '2027-01-02');
  assert.equal(bitenGun(new Date('2027-01-02T21:01:00Z')), null);
  const k = (id: string, tarih: string, x: Partial<Ozet> = {}) => o({ id, tarih, oncelik: 'planla', urun: id, ...x });
  const ilk = gunOzeti([k('A', '2027-01-01'), k('B', '2027-01-02')], '2027-01-02');
  assert.deepEqual([ilk.toplam, ilk.gorulen], [1, ['A', 'B']]);
  const son = gunOzeti([k('B', '2027-01-02'), k('GECE', '2027-01-02'), k('C', '2027-01-03', { cvss: 5 })], '2027-01-03', ilk.gorulen);
  assert.deepEqual([son.toplam, son.kritik, son.kritikler.map((x) => x.id)], [2, 1, ['GECE']]);
});
test('Günlük özet iletisi: bütün ürünler yazılır, aynı ürün sayıyla tek satırda, çok yoğun gün sınır içinde', () => {
  const kur = (n: number, ad: (i: number) => string) => [...Array(n)].map((_, i) => o({ id: `CVE-2027-${1000 + i}`, urun: ad(i), oncelik: 'planla', tarih: '2027-01-02' }));
  const ilet = (l: Ozet[], dil: 'tr' | 'en' = 'tr') => gunIleti(gunOzeti(l, '2027-01-02'), '2027-01-02', dil);
  const l = kur(16, (i) => (i < 3 ? 'Aynı<b>' : `Ürün${i}`));
  const x = ilet(l);
  assert.deepEqual(x.anahtarlar, ['gun-2027-01-02']);
  assert.ok(x.yazi.includes('Aynı&lt;b&gt; (3 açık)') && x.yazi.includes('yeni doğrulanan açık yok') && x.yazi.includes('https://yamavakti.com/#CVE-2027-1000"'));
  for (let i = 3; i < 16; i++) assert.ok(x.yazi.includes(`Ürün${i}`), `Ürün${i} gizli kaldı`);
  assert.ok(x.yazi.includes('<b>Diğerleri:</b>') && !x.yazi.includes('ürün daha'));
  const z = ilet(kur(300, (i) => `Ürün ${i} ${'x'.repeat(200)}`)).yazi;
  assert.ok(z.replace(/<[^>]+>/g, '').length < 4096 && z.split('<a ').length - 1 <= 100 && /ve \d+ ürün daha/.test(z));
  const y = ilet([...l, o({ id: 'CVE-2027-9', tarih: '2027-01-02' })], 'en').yazi;
  assert.ok(y.includes('Used in attacks (1)') && !y.includes('No new flaw'));
});
