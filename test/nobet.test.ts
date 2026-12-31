import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Akis, Bildirim, Ozet } from '../src/tur';
import { sorunlar } from '../toplayici/nobet';
import { rss } from '../toplayici/rss';

const simdi = Date.parse('2026-12-31T12:00:00Z');
const once = (s: number) => new Date(simdi - s * 36e5).toISOString();
const o = (x: Partial<Ozet> = {}): Ozet => ({ id: 'CVE-2026-1', baslik: 'A & B <script>', urun: 'X', tarih: '2026-12-31', oncelik: 'hemen', nedenler: ['kev'], roller: [], kaynaklar: ['kev'], ...x });
const akis = (x: Partial<Akis> = {}): Akis => ({ surum: 1, uretim: once(0.2), kaynaklar: [{ id: 'sgb', durum: 'tamam', son: once(0.2), adet: 1 }], kayitlar: [o()], ...x });
const b: Bildirim[] = [{ kaynak: 'sgb', no: 'TR-26-1', baslik: 'Örnek', tarih: '2026-12-30', url: 'https://siberguvenlik.gov.tr/x', cve: [], cozum: 'GİZLİ METİN' }];

test('Nöbetçi: sağlam veride susar, bozulunca neyin bozulduğunu söyler', () => {
  assert.deepEqual(sorunlar(akis(), b, simdi), []);
  assert.equal(sorunlar(null, b, simdi).length, 1);
  assert.match(sorunlar(akis({ uretim: once(2) }), b, simdi)[0], /120 dakikadır/);
  assert.equal(sorunlar(akis({ uretim: 'bozuk' }), b, simdi).length, 1);
  const k = (son: string | null) => akis({ kaynaklar: [{ id: 'sgb', durum: 'hata', son, adet: 0 }] });
  assert.deepEqual(sorunlar(k(once(1)), b, simdi), []);
  assert.deepEqual(sorunlar(k(once(7)), b, simdi), ['SGB 7 saattir alınamıyor.']);
  assert.deepEqual(sorunlar(k(null), b, simdi), ['SGB hiç alınamadı.']);
  assert.equal(sorunlar(akis(), [{ ...b[0], tarih: '2026-12-10' }], simdi).length, 1);
  assert.equal(sorunlar(akis({ kayitlar: [o({ tarih: '2026-12-26' })] }), b, simdi).length, 1);
});
test('RSS: öncelikli kayıtlar, kaçışlı metin; SGB yalnız Türkçede ve metni olmadan', () => {
  const a = akis({ kayitlar: [o(), o({ id: 'CVE-2026-2', oncelik: 'planla' })] });
  const tr = rss(a, b, 'tr');
  assert.equal(tr.match(/<item>/g)?.length, 2);
  assert.ok(tr.includes('yamavakti.com/#CVE-2026-1') && !tr.includes('CVE-2026-2') && tr.includes('TR-26-1'));
  assert.ok(!tr.includes('<script>') && !tr.includes('&lt;script') && !tr.includes('GİZLİ'));
  assert.equal(rss(a, b, 'en').match(/<item>/g)?.length, 1);
});
