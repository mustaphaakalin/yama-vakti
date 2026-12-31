import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Akis, Bildirim, Ozet } from '../src/tur';
import { iletiler, ozetIleti } from '../toplayici/ileti';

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
