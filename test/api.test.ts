import assert from 'node:assert/strict';
import { test } from 'node:test';
import { istek } from '../sunucu/api';
import { NEDEN, ONCELIK, ayrinti, dosyalar, kova, kovalar, paketKovalari, satir, sorgula } from '../sunucu/bicim';
import { yaz, type Surumler } from '../src/surum';
import { paketTablosu } from '../src/dagitim';
import { dilim, type Akis, type Kayit, type Ozet } from '../src/tur';

const oz = (x: Partial<Ozet> = {}): Ozet => ({ id: 'CVE-2026-1000', baslik: 'FortiOS flaw', urun: 'Fortinet FortiOS', tarih: '2026-12-30', oncelik: 'hemen', nedenler: ['kev', 'fidye'], roller: ['ag'], kaynaklar: ['cve', 'kev'], cvss: 9.8, epss: 0.4, son: '2027-01-03', ...x });
const akis = { surum: 1, uretim: '2026-12-31T10:00:00.000Z', kaynaklar: [{ id: 'kev', durum: 'tamam', son: '2026-12-31T10:00:00.000Z', adet: 1 }, { id: 'nvd', durum: 'hata', son: null, adet: 0 }], kayitlar: [oz(), oz({ id: 'CVE-2026-1001', oncelik: 'planla', nedenler: ['cvss7'], cvss: undefined, epss: undefined, son: undefined })] } as Akis;
const tablo: Surumler = {
  'CVE-2026-1000': [{ s: 'Fortinet', u: 'FortiOS', v: 'h', a: [[1, '7.2.0', '7.2.9', '']] }],
  'CVE-2026-1001': [{ s: 'Fortinet', u: 'FortiOS', v: '?', a: [[1, '6.0', '', '6.4.1']], eksik: 1 }],
};
const kayit = { id: 'CVE-2026-1000', baslik: 'b', aciklama: 'a', yayin: '2026-12-30T00:00:00.000Z', guncel: '2026-12-30T00:00:00.000Z', urunler: [{ satici: 'Fortinet', urun: 'FortiOS', etkilenen: ['7.2.0 – < 7.2.9'], duzeltilen: ['7.2.9'] }], paketler: [], cvss: [{ puan: 9.8, surum: '3.1', vektor: 'v', kaynak: 'nvd' }], cwe: ['CWE-78'], bildirimler: [], baglantilar: [], kaynaklar: ['cve'], roller: ['ag'], oncelik: 'hemen', nedenler: ['kev'], cozum: 'Upgrade' } as Kayit;
const k = kovalar(akis.kayitlar, tablo, akis.uretim);
const pk = paketKovalari(paketTablosu([{ no: 'USN-7-1', t: '2026-12-20', c: ['CVE-2026-1000', 'CVE-2026-55555'], f: [['Ubuntu 24.04 LTS', 'fortios', '7.2.4-1ubuntu0.2']] }]), akis.uretim, [{ ad: 'Ubuntu', no: 'ubuntu', t: [], l: [['24.04', '2029-05-31', 0, '']] }]);
const env = { ASSETS: { fetch: async (r: any) => {
  const y = new URL(r.url).pathname;
  const v = y === '/api/v1/summary.json' ? { updated: akis.uretim } : y === `/veri/ayrinti/${dilim(kayit.id)}.json` ? { [kayit.id]: kayit } : y.startsWith('/veri/ayrinti/') ? {} : /products\/(\d+)/.test(y) ? k[Number(/(\d+)\.json/.exec(y)![1])]  : /packages\/(\d+)/.test(y) ? pk[Number(/(\d+)\.json/.exec(y)![1])] : null;
  return v ? Response.json(v) : new Response('', { status: 404 });
} } };
const al = async (yol: string, o?: RequestInit) => { const r = await istek(new Request(`https://yamavakti.com${yol}`, o), env); return { r, v: r.status === 204 ? null : await r.json() as any }; };

test('api: satırda bütün alanlar vardır, bilinmeyen null olur', () => {
  const [a, b] = akis.kayitlar.map(satir);
  assert.deepEqual(Object.keys(a), Object.keys(b));
  assert.equal(a.priority, 'now'); assert.equal(a.exploited, true); assert.equal(a.ransomware, true); assert.equal(a.severity, 'critical');
  assert.equal(b.cvss, null); assert.equal(b.cisa_due_date, null); assert.equal(b.exploited, false);
  assert.ok(!Object.values(a).includes(undefined as never));
});
test('api: kod adları tekildir', () => { for (const o of [NEDEN, ONCELIK]) assert.equal(new Set(Object.values(o)).size, Object.keys(o).length); });
test('api: özet sayıları ve acil listesi', () => {
  const d = dosyalar(akis);
  assert.deepEqual([d['summary.json'].total, d['summary.json'].now, d['summary.json'].plan, d['summary.json'].cisa_due_7_days, d['summary.json'].sources_failing], [2, 1, 1, 1, 1]);
  assert.equal(d['urgent.json'].count, 1); assert.equal(d['vulnerabilities.json'].items.length, 2);
});
test('api: sürüm sorgusu ürün adının yazılışına takılmaz, emin olmadığını söyler', () => {
  for (const ad of ['FortiOS', 'fortinet  fortios', 'FORTINET_FORTIOS']) {
    const s = sorgula(ad, '7.2.4', k[kova(yaz(ad))]);
    assert.deepEqual(s.counts, { affected: 1, unknown: 1, not_affected: 0, patched: 0 });
    assert.equal(s.affected[0].first_unaffected_version, '7.2.9');
  }
  assert.equal(sorgula('FortiOS', '7.2.9', k[kova('fortios')]).counts.not_affected, 1);
  const y = sorgula('constructor', '1.0', JSON.parse(JSON.stringify(k[kova('constructor')])));
  assert.equal(y.product_found, false); assert.match(y.note, /does not mean you are safe/);
});
test('api: destek bitiş tarihi, açık kaydı olmayan üründe de gelir', () => {
  const g = kovalar(akis.kayitlar, tablo, akis.uretim, [{ ad: 'PostgreSQL', no: 'postgresql', t: ['postgres'], l: [['14', '2026-11-12', 1, '14.5'], ['18', '2030-11-14', 0, ''], ['9', '', 1, ''], ['20', '', 0, '']] }]);
  const bak = (ad: string, s: string) => sorgula(ad, s, JSON.parse(JSON.stringify(g[kova(yaz(ad))])), Date.parse('2027-01-01T00:00:00Z'));
  for (const ad of ['postgresql', 'POSTGRES']) assert.deepEqual(bak(ad, '14.5').support, { branch: '14', end_date: '2026-11-12', ended: true, source: 'endoflife.date', url: 'https://endoflife.date/postgresql' });
  assert.equal(bak('postgres', '14.5').product_found, false);
  assert.equal(bak('postgres', '18.1').support!.ended, false);
  assert.deepEqual([bak('postgres', '9.6').support!.end_date, bak('postgres', '9.6').support!.ended], [null, true]);
  for (const s of ['20.1', '13.1']) assert.equal(bak('postgres', s).support, null);
  assert.equal(sorgula('FortiOS', '7.2.4', k[kova('fortios')]).support, null);
  const { d: _, ...eski } = k[kova('fortios')]; assert.equal(sorgula('FortiOS', '7.2.4', eski).support, null);
});
test('api: cve adresi', async () => {
  for (const y of ['/api/v1/cve/CVE-2026-1000', '/api/v1/cve/cve-2026-1000.json']) {
    const { r, v } = await al(y);
    assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), '*');
    assert.equal(v.solution, 'Upgrade'); assert.equal(v.workaround, null); assert.equal(v.affected[0].fixed_versions[0], '7.2.9'); assert.equal(v.cvss[0].severity, 'critical');
  }
  assert.equal((await al('/api/v1/cve/CVE-2020-1')).r.status, 400);
  const yok = await al('/api/v1/cve/CVE-2020-1111'); assert.equal(yok.r.status, 404); assert.equal(yok.r.headers.get('cache-control'), 'no-store');
  assert.equal((await al('/api/v1/cve/..%2f..%2fx')).r.status, 400);
});
test('api: check adresi ve hatalı istekler', async () => {
  const { r, v } = await al('/api/v1/check?product=FortiOS&version=7.2.4');
  assert.equal(r.status, 200); assert.equal(v.affected[0].id, 'CVE-2026-1000');
  for (const y of ['?product=FortiOS', '?version=1', '?product=a&version=1', '?product=FortiOS&version=latest', `?product=${'a'.repeat(200)}&version=1`]) assert.equal((await al(`/api/v1/check${y}`)).r.status, 400);
  assert.equal((await al('/api/v1/check', { method: 'POST' })).r.status, 405);
  assert.equal((await al('/api/v1/check', { method: 'OPTIONS' })).r.status, 204);
});
test('api: dağıtım yamaları ve lisansı', () => {
  const a = ayrinti({ ...kayit, dagitim: [{ d: 'Debian 12', p: 'linux', s: '6.1-1', no: 'DSA-1-1' }, { d: 'Ubuntu 20.04 LTS (Pro)', p: 'linux', s: '5.4', no: 'USN-1-1' }], bildirimler: [{ kaynak: 'debian', no: 'DSA-1-1', baslik: '', url: 'https://x', tarih: '' }] }, akis.uretim).distribution_fixes;
  assert.deepEqual(a.map((x) => [x.license, x.requires_ubuntu_pro, x.url]), [['CC-BY-4.0', false, 'https://x'], ['CC-BY-SA-4.0', true, null]]);
  assert.deepEqual(ayrinti(kayit, akis.uretim).distribution_fixes, []);
});
test('api: ayrıntı alanları', () => assert.equal(ayrinti(kayit, akis.uretim).updated, akis.uretim));
test('api: Debian/Ubuntu paketi sorgusu', async () => {
  const c = (v: string, d = 'ubuntu-24.04', p = 'fortios') => al(`/api/v1/check?product=${p}&version=${encodeURIComponent(v)}&distro=${d}`);
  const a = (await c('7.2.4-1ubuntu0.1')).v;
  assert.deepEqual(a.counts, { affected: 2, unknown: 1, not_affected: 0, patched: 0 });
  assert.deepEqual([a.affected[0].id, a.affected[0].title, a.affected[0].fixed_package_version, a.affected[0].advisory_url], ['CVE-2026-1000', 'FortiOS flaw', '7.2.4-1ubuntu0.2', 'https://ubuntu.com/security/notices/USN-7-1']);
  assert.deepEqual([a.affected[1].title, a.affected[1].priority], [null, null]);
  assert.deepEqual(Object.keys(a.affected[1]).sort(), Object.keys((await al('/api/v1/check?product=FortiOS&version=7.2.4')).v.affected[0]).sort());
  assert.equal(a.distribution.latest_security_update.status, 'update_available'); assert.equal(a.support.end_date, '2029-05-31');
  const b = (await c('7.2.4-1ubuntu0.2', 'Ubuntu%2024.04')).v;
  assert.deepEqual(b.counts, { affected: 0, unknown: 1, not_affected: 0, patched: 2 }); assert.equal(b.distribution.latest_security_update.status, 'installed');
  const y = (await c('1.0-1', 'ubuntu-24.04', 'yokpaket')).v;
  assert.deepEqual([y.product_found, y.distribution.package_found, y.distribution.latest_security_update], [false, false, null]); assert.match(y.note, /source package/);
  assert.equal((await c('7.2.4-1', 'ubuntu-12.04')).r.status, 400); assert.equal((await c('7.2.4-1', 'rhel-9')).v.error.code, 'invalid_distro'); assert.equal((await c('en yeni')).v.error.code, 'invalid_version');
  assert.deepEqual(Object.keys(a), Object.keys((await al('/api/v1/check?product=FortiOS&version=7.2.4')).v));
});
