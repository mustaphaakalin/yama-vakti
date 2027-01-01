import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Kayit } from '../src/tur';
import type { Havuz } from '../toplayici/birlestir';
import { haritaXml, sayfaGuncelle, sayfaHtml, type Sayfa } from '../toplayici/sayfa';

const k = (x: Partial<Kayit> = {}): Kayit => ({ id: 'CVE-2026-10001', baslik: 'Bug <img src=x onerror=1>', aciklama: 'Bad "thing" </div><script>alert(1)</script>', yayin: '2026-12-30T00:00:00Z', guncel: '', urunler: [{ satici: 'Acme', urun: 'Box', etkilenen: ['< 2'], duzeltilen: ['2.0'] }], paketler: [], cvss: [{ puan: 9.1, surum: '3.1', vektor: '', kaynak: 'NVD' }], cwe: ['CWE-89'], bildirimler: [], baglantilar: [], uretici: 'javascript:alert(1)', kaynaklar: ['cve'], roller: [], oncelik: 'hafta', nedenler: ['kritikPoc'], ...x });
const h = (...l: Kayit[]): Havuz => new Map(l.map((x) => [x.id, x]));
const G1 = '2026-12-31T00:00:00Z', G2 = '2027-01-01T00:00:00Z';

test('Sayfa yalnız öncelikli ve SGB kayıtlarına açılır; öncelik düşse de kalır', () => {
  const l = sayfaGuncelle([], h(k(), k({ id: 'CVE-2026-10002', oncelik: 'planla' }), k({ id: 'CVE-2026-10003', oncelik: 'izle', kaynaklar: ['sgb'] }), k({ id: 'GHSA-aaaa-bbbb-cccc', oncelik: 'hemen' })), new Set(), G1);
  assert.deepEqual(l.map((x) => x.id), ['CVE-2026-10001', 'CVE-2026-10003']);
  assert.equal(sayfaGuncelle(l, h(k({ oncelik: 'planla' }), k({ id: 'CVE-2026-10003', kaynaklar: ['sgb'] })), new Set(), G1).length, 2);
});
test('Değişiklik tarihi yalnız içerik değişince ilerler', () => {
  const l = sayfaGuncelle([], h(k()), new Set(['CVE-2026-10001']), G1);
  assert.equal(sayfaGuncelle(l, h(k()), new Set(), G2)[0].degisti, '2026-12-31');
  assert.equal(sayfaGuncelle(l, h(k({ baslik: 'x' })), new Set(), G2)[0].degisti, '2027-01-01');
  assert.equal(sayfaHtml(sayfaGuncelle(l, h(k()), new Set(['CVE-2026-10001']), G2)[0]), sayfaHtml(l[0]));
});
test('Havuzdan çıkan sayfa durur, geri çekilen CVE silinir, sınırda önce sıradan eskiler gider', () => {
  const s = (id: string, tarih: string, nedenler: Sayfa['nedenler'] = []): Sayfa => ({ ...sayfaGuncelle([], h(k({ id })), new Set([id]), G1)[0], tarih, nedenler });
  const l = sayfaGuncelle([s('CVE-2026-1001', '2026-11-01'), s('CVE-2026-1002', '2026-12-30')], h(), new Set(), G1);
  assert.deepEqual(l.map((x) => [x.id, x.listede]), [['CVE-2026-1001', false]]);
  const e = [s('CVE-2025-1001', '2025-01-01', ['kev']), s('CVE-2026-1003', '2026-10-01'), s('CVE-2026-1004', '2026-11-01')];
  assert.deepEqual(sayfaGuncelle(e, h(), new Set(), G1, 2).map((x) => x.id), ['CVE-2025-1001', 'CVE-2026-1004']);
});
test('Sayfada kaynak metni kod olarak çalışmaz', () => {
  const [s] = sayfaGuncelle([], h(k()), new Set(), G1);
  const x = sayfaHtml(s);
  assert.ok(!/<script|<img|javascript:/i.test(x));
  assert.ok(x.includes('Acme Box') && x.includes('2.0') && x.includes('9,1') && x.includes('/cve/CVE-2026-10001"'));
  assert.ok(haritaXml([s]).includes('<loc>https://yamavakti.com/cve/CVE-2026-10001</loc><lastmod>2026-12-31</lastmod>'));
});
test('Sayfada dağıtım yaması ve duyuru bağlantısı; düzeltilmiş sürüm yok cümlesi çıkmaz', () => {
  const y = sayfaHtml(sayfaGuncelle([], h(k({ urunler: [], dagitim: [{ d: 'Ubuntu 24.04 LTS', p: 'php8.3', s: '8.3.6-1', no: 'USN-9001-1' }] })), new Set(), G1)[0]);
  assert.match(y, /Ubuntu 24\.04 LTS, php8\.3: <strong>8\.3\.6-1<\/strong> \(<a href="https:\/\/ubuntu\.com\/security\/notices\/USN-9001-1"/);
  assert.doesNotMatch(y, /düzeltilmiş sürüm yazmıyor/);
});
