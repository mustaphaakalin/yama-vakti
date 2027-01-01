import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { oncelikBul } from '../src/oncelik';
import { rolBul } from '../src/rol';
import { dilim, type Kayit } from '../src/tur';
import * as B from '../toplayici/birlestir';
import { cveOku, cveUrl, deltaOku } from '../toplayici/kaynaklar/cve';
import { epssOku } from '../toplayici/kaynaklar/epss';
import { euvdOku } from '../toplayici/kaynaklar/euvd';
import { dagitimGetir, duyuruOku, enYeniler, surumAdi, yamaTablosu } from '../toplayici/kaynaklar/dagitim';
import { destekOku } from '../toplayici/kaynaklar/destek';
import { ghsaOku, zararliOku } from '../toplayici/kaynaklar/ghsa';
import { icsOku } from '../toplayici/kaynaklar/ics';
import { kevOku } from '../toplayici/kaynaklar/kev';
import { nvdOku } from '../toplayici/kaynaklar/nvd';
import { rhsaOku } from '../toplayici/kaynaklar/rhsa';
import { sgbOku } from '../toplayici/kaynaklar/sgb';
import { duz, guvenliUrl } from '../toplayici/metin';

const oku = (ad: string) => JSON.parse(readFileSync(`test/ornek/${ad}.json`, 'utf8'));
const k = (x: Partial<Kayit> = {}): Kayit => ({ ...B.bosKayit('CVE-2026-1000', 'Başlık', '', '2026-12-30T00:00:00.000Z'), ...x });
const cvss = (puan: number) => [{ puan, surum: '3.1', vektor: '', kaynak: 'CNA' }];
const kev = { eklendi: '2026-12-30', son: '2027-01-02', ad: 'x', eylem: '', fidye: false, adli: false };

test('CVE kaydı: puan, SSVC, düzeltilen sürüm (gerçek kayıt)', () => {
  const c = cveOku(oku('cve'))!;
  assert.equal(c.id, 'CVE-2026-160619');
  assert.equal(c.cvss[0].puan, 9.2);
  assert.deepEqual(c.ssvc, { istismar: 'active', otomatik: 'yes', etki: 'total' });
  assert.deepEqual(c.urunler[0].duzeltilen, ['26.0.8', '25.0.15']);
  assert.deepEqual(c.cwe, ['CWE-502']);
  assert.equal(cveOku({ cveMetadata: { state: 'REJECTED' } }), null);
  assert.match(cveUrl('CVE-2026-160619'), /2026\/160xxx\/CVE-2026-160619\.json$/);
  assert.match(cveUrl('CVE-2020-0601'), /2020\/0xxx\//);
});
test('Üreticinin çözümü ve duyurusu CVE kaydından gelir (gerçek Fortinet kaydı)', () => {
  const c = cveOku(oku('cve-uretici'))!;
  assert.match(c.cozum!, /^Upgrade to FortiWeb version 8\.0\.6 or above\n/);
  assert.match(c.uretici!, /^https:\/\/fortiguard\.fortinet\.com\//);
  assert.equal(c.gecici, undefined);
});
test('RHSA yalnızca eldeki CVE’ye bağlanır, en yeni altısı kalır ve CVE yenilenince korunur', () => {
  const h: B.Havuz = new Map([['CVE-2026-1000', k({ kaynaklar: ['cve'] })]]);
  const l = rhsaOku([...Array(9)].map((_, i) => ({ RHSA: `RHSA-2026:${i + 1}`, severity: 'important', released_on: `2026-12-0${i + 1}T00:00:00Z`, CVEs: ['CVE-2026-1000', 'CVE-2026-2'] })));
  B.rhsaUygula(h, l);
  assert.equal(h.size, 1);
  assert.deepEqual(h.get('CVE-2026-1000')!.bildirimler.map((b) => b.no), [9, 8, 7, 6, 5, 4].map((n) => `RHSA-2026:${n}`));
  B.cveEkle(h, k({ kaynaklar: ['cve'] }));
  assert.deepEqual(h.get('CVE-2026-1000')!.kaynaklar, ['cve', 'rhsa']);
  assert.throws(() => rhsaOku({ message: 'x' }));
});
const osv = (id: string, af: [string, string, string, string[]?][], x = {}) => ({
  id, published: '2026-12-20T10:00:00Z', upstream: id.startsWith('USN') ? ['UBUNTU-CVE-2026-1000', 'UBUNTU-CVE-2026-1001'] : ['CVE-2026-1000', 'DEBIAN-CVE-2026-1000'],
  affected: af.map(([e, name, fixed, c]) => ({ package: { ecosystem: e, name }, ranges: [{ type: 'ECOSYSTEM', events: [{ introduced: '0' }, { fixed }] }], ...(c ? { database_specific: { cves_map: { cves: c.map((y) => ({ id: y })) } } } : {}) })), ...x,
});
test('Debian ve Ubuntu duyurusu: dağıtım adı, yalnızca ilgili CVE, geri çekilen', () => {
  assert.deepEqual(['Debian:12', 'Ubuntu:24.04:LTS', 'Ubuntu:26.10', 'Ubuntu:Pro:18.04:LTS', 'Ubuntu:Pro:FIPS-updates:22.04:LTS', 'Alpine:v3'].map(surumAdi), ['Debian 12', 'Ubuntu 24.04 LTS', 'Ubuntu 26.10', 'Ubuntu 18.04 LTS (Pro)', null, null]);
  assert.deepEqual(duyuruOku(osv('DSA-6001-1', [['Debian:12', 'linux', '6.1.147-1'], ['Debian:13', 'linux', '0']])), { no: 'DSA-6001-1', t: '2026-12-20', c: ['CVE-2026-1000'], f: [['Debian 12', 'linux', '6.1.147-1']] });
  const u = duyuruOku(osv('USN-9001-1', [['Ubuntu:24.04:LTS', 'php8.3', '8.3.6-1', ['CVE-2026-1000', 'CVE-2026-1001']], ['Ubuntu:22.04:LTS', 'php8.1', '8.1.2-1', ['CVE-2026-1001']]]))!;
  assert.deepEqual(u.f, [['Ubuntu 24.04 LTS', 'php8.3', '8.3.6-1'], ['Ubuntu 22.04 LTS', 'php8.1', '8.1.2-1', ['CVE-2026-1001']]]);
  assert.deepEqual(yamaTablosu([u]).get('CVE-2026-1000')!.map((x) => x.y.d), ['Ubuntu 24.04 LTS']);
  assert.equal(duyuruOku(osv('DSA-6001-1', [], { withdrawn: '2026-12-21' })), null);
  assert.throws(() => duyuruOku({ message: 'x' }));
});
test('Dağıtım satırları: sıra, paket sınırı, yenileyen duyuru, CVE yenilenince ve duyuru gidince doğru kalır', () => {
  const l = [
    osv('USN-9001-1', [['Ubuntu:Pro:20.04:LTS', 'linux', '5.4-1'], ['Ubuntu:24.04:LTS', 'linux-aws', '6.8-2'], ['Ubuntu:24.04:LTS', 'linux-gcp', '6.8-3'], ['Ubuntu:24.04:LTS', 'linux', '6.8-1'], ['Ubuntu:26.04:LTS', 'linux', '7.0-1']]),
    osv('USN-9001-2', [['Ubuntu:24.04:LTS', 'linux', '6.8-9']], { published: '2026-12-22T00:00:00Z' }), osv('DSA-6001-1', [['Debian:12', 'linux', '6.1-1'], ['Debian:13', 'linux', '6.12-1']]),
  ].map((x) => duyuruOku(x)!);
  const h: B.Havuz = new Map([['CVE-2026-1000', k({ kaynaklar: ['cve'] })], ['CVE-2026-5', k({ id: 'CVE-2026-5', kaynaklar: ['cve'] })]]);
  assert.equal(B.dagitimUygula(h, l), 1);
  const x = h.get('CVE-2026-1000')!;
  assert.deepEqual(x.dagitim!.map((y) => `${y.d}|${y.p}|${y.s}`), ['Debian 13|linux|6.12-1', 'Debian 12|linux|6.1-1', 'Ubuntu 26.04 LTS|linux|7.0-1', 'Ubuntu 24.04 LTS|linux|6.8-9', 'Ubuntu 24.04 LTS|linux-aws|6.8-2', 'Ubuntu 20.04 LTS (Pro)|linux|5.4-1']);
  assert.deepEqual(x.kaynaklar, ['cve', 'debian', 'ubuntu']);
  assert.deepEqual(x.bildirimler.map((b) => b.url), ['https://security-tracker.debian.org/tracker/DSA-6001-1', 'https://ubuntu.com/security/notices/USN-9001-1', 'https://ubuntu.com/security/notices/USN-9001-2']);
  B.cveEkle(h, k({ kaynaklar: ['cve'] })); B.dagitimUygula(h, l);
  assert.equal(h.get('CVE-2026-1000')!.dagitim!.length, 6); assert.equal(h.get('CVE-2026-1000')!.bildirimler.length, 3);
  B.dagitimUygula(h, []);
  assert.deepEqual([h.get('CVE-2026-1000')!.dagitim, h.get('CVE-2026-1000')!.bildirimler, h.get('CVE-2026-1000')!.kaynaklar], [undefined, [], ['cve']]);
});
test('Dağıtım listesi: imleçten sonrası okunur, eskisi kalır, hata imleci ilerletmez', async () => {
  const asil = globalThis.fetch;
  const istenen: string[] = [];
  let csv = '2026-12-21T00:00:00Z,DSA-6002-1\n2026-12-20T00:00:00Z,DEBIAN-CVE-2026-1\n2026-12-19T00:00:00Z,DSA-6001-1\n';
  let bozuk = false;
  globalThis.fetch = (async (u: any) => {
    const ad = String(u).split('/').at(-1)!;
    if (ad === 'modified_id.csv') return new Response(csv);
    istenen.push(ad);
    return bozuk ? new Response('', { status: 404 }) : Response.json(osv(ad.replace('.json', ''), [['Debian:12', 'linux', '1']]));
  }) as typeof fetch;
  try {
    const a = await dagitimGetir('debian', [], null);
    assert.deepEqual([a.l.map((x) => x.no), a.imlec, a.yeni], [['DSA-6002-1', 'DSA-6001-1'], '2026-12-21T00:00:00Z', 2]);
    const b = await dagitimGetir('debian', a.l, a.imlec);
    assert.deepEqual([b.l.length, b.imlec, b.yeni], [2, a.imlec, 0]);
    csv = [6003, 6004, 6005].map((n) => `2026-12-25T00:00:00Z,DSA-${n}-1\n`).join('') + csv; bozuk = true;
    await assert.rejects(dagitimGetir('debian', a.l, a.imlec));
  } finally { globalThis.fetch = asil; }
  assert.equal(istenen.length, 5);
  assert.equal(enYeniler([...Array(900)].map((_, i) => `DSA-${i + 1}-1`), /^(DSA|DLA)-(\d+)-\d+$/).size, 400);
});
test('Zararlı paket: sürümler tek satırda, bütün sürümler boş, geri çekilen silme işareti', () => {
  const a = (r: string[], x = {}) => ({ ghsa_id: 'GHSA-aaaa-bbbb-cccc', published_at: '2026-12-30T10:00:00Z', vulnerabilities: r.map((y) => ({ package: { ecosystem: 'npm', name: 'kotu' }, vulnerable_version_range: y })), ...x });
  assert.deepEqual(zararliOku([a(['= 1.0.1', '= 1.0.2'])]), [['GHSA-aaaa-bbbb-cccc', 'npm', 'kotu', '1.0.1, 1.0.2', '2026-12-30']]);
  assert.equal(zararliOku([a(['>= 0'])])[0][3], '');
  assert.equal(zararliOku([a(['>= 0.5.0'])])[0][3], '>= 0.5.0');
  assert.equal(zararliOku([a(['= 1'], { withdrawn_at: '2026-12-31' })])[0][2], '');
});
test('Destek tarihleri okunur', () => {
  assert.deepEqual(destekOku({ result: [{ name: 'fortios', label: 'FortiOS', aliases: [], releases: [{ name: '7.2', isEol: true, eolFrom: '2026-09-30', latest: null }] }] }), [{ ad: 'FortiOS', no: 'fortios', t: [], l: [['7.2', '2026-09-30', 1, '']] }]);
});
test('Yarıda kesilen değişiklik günlüğü okunur', () => {
  const tam = JSON.stringify([{ fetchTime: 'b', new: [{ cveId: 'X' }], updated: [] }, { fetchTime: 'a', new: [], updated: [] }], null, 2);
  assert.equal(deltaOku(tam).length, 2);
  assert.equal(deltaOku(tam.slice(0, -12)).length, 1);
  assert.equal(deltaOku('[\n  {\n    "fetch').length, 0);
});
test('SGB bildirimi: bölümler, CVE listesi, bağlantı', () => {
  const l = sgbOku(oku('sgb'));
  assert.equal(l.length, 20);
  assert.equal(l[0].no, 'TR-26-1838');
  assert.equal(l[0].baslik, 'Volosoft Bilişim - ABP Framework CMS Kit Güvenlik Bildirimi');
  assert.equal(l[0].url, 'https://siberguvenlik.gov.tr/guvenlik-bildirimleri/detay/tr-26-1838');
  assert.equal(l.find((b) => b.no === 'TR-26-1834')!.cve.length, 51);
  const desc = '<h3><strong>Genel Bilgi</strong></h3>\r\n<p>x CVE-2026-1</p><h3>Etki</h3><p>A&uuml;<o:p></o:p></p><h3>Çözüm</h3><ul><li>Güncelle</li></ul><h3>Kaynaklar</h3>';
  const [b] = sgbOku({ models: [{ title: 'TR-26-1 (A (B) C)', slug: 'tr-26-1', date: '2026-12-30 07:27:00.5', active: true, desc }] });
  assert.deepEqual([b.baslik, b.etki, b.cozum], ['A (B) C', 'Aü', '• Güncelle']);
  assert.equal(b.tarih, '2026-12-30');
  assert.equal(sgbOku({ models: [{ title: 'x', slug: 'tr-26-2', date: '2026-12-30 21:30:00.1', desc: '' }] })[0].tarih, '2026-12-31');
  assert.deepEqual(sgbOku({ models: [{ title: 'x', slug: '../kotu', desc: '' }] }), []);
  assert.throws(() => sgbOku({}));
});
test('NVD: yalnızca NVD puanı alınır', () => {
  const n = nvdOku({ id: 'CVE-1', vulnStatus: 'Analyzed', metrics: { cvssMetricV31: [{ source: 'nvd@nist.gov', cvssData: { version: '3.1', baseScore: 9.8, vectorString: 'v' } }, { source: 'cna@x', cvssData: { version: '3.1', baseScore: 5, vectorString: 'v' } }] }, weaknesses: [{ description: [{ value: 'NVD-CWE-noinfo' }, { value: 'CWE-79' }] }] });
  assert.deepEqual([n.cvss.length, n.cvss[0].puan, n.cwe], [1, 9.8, ['CWE-79']]);
});
test('EPSS, EUVD, GHSA, ICS, KEV ayrıştırma', () => {
  const e = epssOku('#model_version:v2025.03.14,score_date:2026-12-30T12:00:00Z\ncve,epss,percentile\nCVE-2026-1,0.5,0.97\n');
  assert.deepEqual([e.tarih, e.puan.get('CVE-2026-1')], ['2026-12-30', [0.5, 0.97]]);
  assert.throws(() => epssOku('<html>'));
  const eu = euvdOku([{ id: 'EUVD-2026-1', aliases: 'GHSA-x\nCVE-2026-102764\n', exploitedSince: 'Oct 16, 2026, 12:00:00 AM' }, { id: 'E2', aliases: 'CVE-2026-2', exploitedSince: 'Oct 15, 2026, 12:00:00 AM', description: 'may have been a false positive' }]);
  assert.deepEqual(eu, [{ cve: 'CVE-2026-102764', id: 'EUVD-2026-1', istismar: '2026-10-16' }]);
  const [g] = ghsaOku(oku('ghsa'));
  assert.deepEqual(g.paketler[0], { eko: 'npm', ad: 'glob', aralik: '>= 9.2.0, < 15.0.14', duzeltilen: '15.0.14' });
  assert.deepEqual(g.cvss.map((c) => c.puan), [3.7]);
  const i = icsOku(oku('ics'));
  assert.equal(i.no, 'ICSA-26-351-09');
  assert.equal(i.cve.length, 6);
  assert.match(i.url, /^https:\/\/www\.cisa\.gov\/news-events\/ics-advisories\/icsa-26-351-09$/);
  assert.throws(() => kevOku({}));
});
test('Öncelik gerekçeden doğar', () => {
  assert.equal(oncelikBul(k({ kev, cvss: cvss(4) })).oncelik, 'hemen');
  assert.equal(oncelikBul(k({ epss: { olasilik: 0.6, yuzdelik: 0.9, tarih: '' } })).oncelik, 'hafta');
  assert.equal(oncelikBul(k({ cvss: cvss(9.8), ssvc: { istismar: 'poc', otomatik: 'no', etki: 'total' } })).oncelik, 'hafta');
  assert.equal(oncelikBul(k({ cvss: cvss(9.8), ssvc: { istismar: 'none', otomatik: 'yes', etki: 'total' } })).oncelik, 'planla');
  assert.deepEqual(oncelikBul(k()), { oncelik: 'izle', nedenler: ['puanYok'] });
  assert.deepEqual(oncelikBul(k({ cvss: cvss(3) })), { oncelik: 'izle', nedenler: ['dusuk'] });
});
test('Rol, kelime sınırıyla bulunur', () => {
  const r = (satici: string, urun: string) => rolBul(k({ urunler: [{ satici, urun, etkilenen: [], duzeltilen: [] }] }));
  assert.deepEqual(r('Cisco', 'IOS XE'), ['ag']);
  assert.deepEqual(r('axios', 'axios'), ['yazilim', 'kutuphane']);
  assert.deepEqual(r('Siemens', 'SIMATIC S7'), ['donanim']);
  assert.deepEqual(rolBul(k({ paketler: [{ eko: 'npm', ad: 'x', aralik: '', duzeltilen: null }] })), ['yazilim', 'kutuphane']);
  // Kütüphane dar bir alandır: eklenti ve web uygulaması girmez, kütüphane Yazılım'dan da eksilmez.
  assert.deepEqual(r('OpenSSL', 'OpenSSL'), ['sistem', 'yazilim', 'kutuphane']);
  assert.deepEqual(r('LibreNMS', 'LibreNMS').includes('kutuphane'), false);
  assert.deepEqual(rolBul(k({ urunler: [{ satici: 'x', urun: 'Bilinmeyen', etkilenen: [], duzeltilen: [] }], baglantilar: ['https://pypi.org/project/x/'] })), ['yazilim', 'kutuphane']);
  // Ürün adı tanınmıyorsa öbür izler konuşur.
  const b = (x: Partial<Kayit>) => rolBul(k({ urunler: [{ satici: 'x', urun: 'Bilinmeyen', etkilenen: [], duzeltilen: [] }], ...x }));
  assert.deepEqual(b({ baslik: 'Bilinmeyen kaydi' }), []);
  assert.deepEqual(b({ baslik: 'Cache::FileCache versions before 2.00 for Perl allow local users' }), ['yazilim', 'kutuphane']);
  assert.deepEqual(b({ baslik: 'Bilinmeyen wireless router command injection' }), ['ag']);
  assert.deepEqual(b({ cwe: ['CWE-89'] }), ['yazilim']);
  assert.deepEqual(b({ baglantilar: ['https://github.com/a/b/commit/1'] }), ['yazilim']);
  assert.deepEqual(rolBul(k({ urunler: [{ satici: 'X', urun: 'Square Payment Gateway', etkilenen: [], duzeltilen: [] }], cvss: [{ puan: 7, surum: '3.1', vektor: '', kaynak: 'Patchstack' }] })), ['yazilim']);
  assert.deepEqual(r('Red Hat', 'Red Hat Enterprise Linux for NVIDIA 26'), ['sistem']);
  assert.deepEqual(r('ZTE', 'NX741J'), ['donanim']);
  assert.deepEqual(r('NVIDIA', 'NeMo Labs'), ['yazilim']);
  assert.deepEqual(r('X', 'Defter for Android'), []);
});
test('Aynı CVE sekiz kaynaktan gelse de tek kayıttır; sıra sonucu değiştirmez', () => {
  const h: B.Havuz = new Map();
  B.kevUygula(h, kevOku({ vulnerabilities: [{ cveID: 'CVE-2026-160619', dateAdded: '2026-12-30', dueDate: '2027-01-02', vendorProject: 'PaperCut', product: 'MF', vulnerabilityName: 'PaperCut MF Deserialization', knownRansomwareCampaignUse: 'Known' }] }), '2026-12-01');
  B.cveEkle(h, cveOku(oku('cve'))!);
  B.bildirimUygula(h, [{ kaynak: 'sgb', no: 'TR-1', baslik: '', tarih: '', url: '', cve: ['CVE-2026-160619'] }]);
  B.nvdHepsi(h, [{ id: 'CVE-2026-160619', cvss: [{ puan: 9.8, surum: '3.1', vektor: '', kaynak: 'NVD' }], cwe: [], durum: 'Analyzed' }]);
  B.epssUygula(h, { tarih: 't', puan: new Map([['CVE-2026-160619', [0.01, 0.5]]]) });
  B.cveEkle(h, cveOku(oku('cve'))!);
  B.bildirimUygula(h, [{ kaynak: 'sgb', no: 'TR-1', baslik: '', tarih: '', url: '', cve: ['CVE-2026-160619'] }]);
  B.hesapla(h);
  assert.equal(h.size, 1);
  const x = h.get('CVE-2026-160619')!;
  assert.deepEqual(x.kaynaklar, ['kev', 'sgb', 'cve', 'nvd', 'epss']);
  assert.deepEqual(x.cvss.map((c) => c.kaynak), ['PaperCut', 'NVD']);
  assert.equal(x.bildirimler.length, 1);
  assert.equal(x.baslik, 'PaperCut MF Deserialization');
  assert.deepEqual(x.nedenler.slice(0, 3), ['kev', 'ssvc', 'fidye']);
  // CISA katalogdan çıkarırsa işaret kalkar.
  B.kevUygula(h, [], '2026-12-01');
  assert.equal(x.kev, undefined);
});
test('GHSA kaydı sonradan CVE alırsa eskisi kapanır', () => {
  const h: B.Havuz = new Map();
  const [g] = ghsaOku(oku('ghsa'));
  B.ghsaUygula(h, [{ ...g, cve: null }], '2026-12-01');
  B.ghsaUygula(h, [g], '2026-12-01');
  assert.deepEqual([...h.keys()], ['CVE-2026-162268']);
});
test('Kaynaktan gelen metin zararsızlaştırılır', () => {
  assert.equal(duz('<p>a</p><script>alert(1)</script>b&#x41;'), 'a\nbA');
  assert.equal(guvenliUrl('javascript:alert(1)'), false);
  assert.equal(guvenliUrl('https://a.b/c'), true);
  assert.ok(dilim('CVE-2026-160619') < 64 && dilim('GHSA-w4g8-mp59-hhc3') < 64);
});
test('SGB, CVE kaydından önce duyurursa listeye girer; kayıt gelince yerine geçer', () => {
  const h: B.Havuz = new Map();
  const b = { kaynak: 'sgb' as const, no: 'TR-26-1841', baslik: 'Logo Yazılım - Logo Pera Güvenlik Bildirimi', tarih: '2026-12-31', url: 'https://siberguvenlik.gov.tr/x', cve: ['CVE-2026-130643'] };
  B.bildirimUygula(h, [{ ...b, no: 'TR-26-1', cve: ['CVE-2026-1'] }, b], new Set(b.cve));
  B.hesapla(h);
  const { akis } = B.cikar(h, [], '2026-12-31T14:00:00.000Z', 14);
  assert.deepEqual(akis.kayitlar.map((k) => [k.id, k.urun, k.oncelik, k.kaynaklar, k.cvss]), [['CVE-2026-130643', 'Logo Yazılım Logo Pera', 'planla', ['sgb'], undefined]]);
  B.cveEkle(h, { ...B.bosKayit('CVE-2026-130643', 'SQLi in Logo Pera', 'metin', '2026-12-31T15:00:00.000Z'), kaynaklar: ['cve'] });
  assert.deepEqual([h.get('CVE-2026-130643')!.baslik, h.get('CVE-2026-130643')!.kaynaklar], ['SQLi in Logo Pera', ['sgb', 'cve']]);
  const eski = { ...B.bosKayit('CVE-2025-1', 'x', '', '2025-10-14T00:00:00.000Z'), kaynaklar: ['cve' as const] };
  h.set(eski.id, eski);
  B.bildirimUygula(h, [{ ...b, no: 'TR-26-2', cve: ['CVE-2025-1'] }]);
  assert.equal(B.olayTarihi(eski), '2026-12-31');
  assert.equal(B.olayTarihi({ ...eski, yayin: '2026-12-29T00:00:00.000Z' }), '2026-12-29');
  assert.equal(B.basliktanUrun({ kaynak: 'sgb', baslik: 'DrayTek Çoklu Ürün Güvenlik Zafiyeti' }).urun, 'DrayTek');
});
