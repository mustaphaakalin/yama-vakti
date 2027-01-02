import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kisaTarih, yuzde } from '../src/bicim';
import { destekBak, type DestekUrun } from '../src/destek';
import { epostaBaglantisi } from '../src/eposta';
import { acikSeviye, haberAyir, hukumBul, type Izleme } from '../src/hukum';
import { paketTablosu } from '../src/dagitim';
import { izlemeler } from '../src/store';
import { taramaEkle, taramaYap } from '../src/gecmis';
import { bitenHafta, haftaOzeti } from '../src/ozet';
import { STRINGS } from '../src/i18n';
import { rehberBul } from '../src/rehber';
import { PAKETLER, paketSirala } from '../src/paketler';
import { ara, dizinAra, esikte, eslesir, gunFarki, gunlere, izlenenler, roleUyar, sonTarihler } from '../src/suz';
import type { Ozet } from '../src/tur';

const o = (x: Partial<Ozet>): Ozet => ({ id: 'CVE-1', baslik: '', urun: '', tarih: '2026-12-30', oncelik: 'hemen', nedenler: ['kev'], roller: [], kaynaklar: ['cve'], ...x });
const simdi = new Date(2026, 11, 31, 23, 30).getTime();

test('İki dilin yapısı aynı, boş metin yok', () => {
  const anahtar = (x: any, y = ''): string[] => Object.entries(x).flatMap(([k, v]) => (typeof v === 'object' ? anahtar(v, `${y}${k}.`) : [`${y}${k}`]));
  assert.deepEqual(anahtar(STRINGS.tr).sort(), anahtar(STRINGS.en).sort());
  const bos = (x: any): boolean => Object.values(x).some((v) => (typeof v === 'object' ? bos(v) : v === ''));
  assert.equal(bos(STRINGS.tr) || bos(STRINGS.en), false);
});
test('İzleme eşleşmesi kelime başından yapılır', () => {
  assert.ok(eslesir('forti', 'Fortinet FortiGate'));
  assert.ok(eslesir('FORTINET', 'fortinet fortios'));
  assert.ok(!eslesir('nas', 'dynasty server'));
  assert.ok(!eslesir('a', 'apache'));
  assert.equal(izlenenler([o({ urun: 'OpenSSH' }), o({ urun: 'Cisco IOS' })], ['cisco']).length, 1);
});
test('Kısa genel adlar tam kelime aranır, Node.js ile nodejs aynıdır', () => {
  for (const x of ['Async JavaScript', 'yahoo serialize-javascript']) assert.ok(!eslesir('java', x), x);
  for (const x of ['Oracle Java SE', 'Eclipse Java', 'java-jwt', 'Java 21']) assert.ok(eslesir('Java', x), x);
  assert.ok(!eslesir('git', 'go-gitea Gitea') && eslesir('git', 'git git') && !eslesir('docker', 'mailcow-dockerized') && eslesir('docker', 'Docker Desktop'));
  for (const y of ['Node.js', 'nodejs', 'node']) for (const x of ['nodejs node', 'Node.js']) assert.ok(eslesir(y, x), `${y} ${x}`);
  assert.ok(!eslesir('node', 'nodemailer') && eslesir('Next.js', 'vercel next.js') && !eslesir('react', 'reactnative-run') && eslesir('react', 'react-server-dom-webpack'));
});
test('Hazır paketler: adlar tekil, iki dilde adı var, seçilen alan başta, gerçek kayıt adlarını bulur', () => {
  for (const p of PAKETLER) { assert.equal(new Set(p.urunler.map((x) => x.toLowerCase())).size, p.urunler.length); assert.ok(STRINGS.tr.pack[p.id] && STRINGS.en.pack[p.id]); }
  assert.equal(paketSirala('ag')[0].id, 'ag');
  assert.equal(paketSirala('sistem')[0].id, 'windows');
  assert.equal(paketSirala('hepsi').length, PAKETLER.length);
  const bul = (id: string, yazi: string) => PAKETLER.find((p) => p.id === id)!.urunler.some((x) => eslesir(x, yazi));
  for (const [id, y] of [['java', 'Oracle Corporation Java SE'], ['java', 'JetBrains IntelliJ IDEA'], ['java', 'Apache Tomcat'], ['web', 'nodejs node'], ['web', 'vercel next.js'], ['windows', 'Microsoft Windows 10 Version 1809'], ['linux', 'OpenBSD OpenSSH'], ['ag', 'Fortinet FortiWeb'], ['ag', 'F5 BIG-IP'], ['masaustu', 'Apple macOS'], ['python', 'Python CPython'], ['dotnet', 'Microsoft .NET Framework 3.5']]) assert.ok(bul(id, y), `${id}: ${y}`);
  assert.ok(!bul('windows', 'Dell iDRAC Service Module for Windows') && !bul('linux', 'Red Hat Enterprise Linux 10') && !bul('java', 'Async JavaScript'));
});
test('Bildirim eşiği: saldırıda kullanılan her zaman geçer, puansız yalnızca "hepsi"nde', () => {
  const p = (cvss?: number, oncelik: Ozet['oncelik'] = 'planla') => o({ cvss, oncelik });
  assert.deepEqual([9.8, 7.5, 5, undefined].map((x) => (['hepsi', 'yuksek', 'kritik'] as const).filter((e) => esikte(p(x), e)).length), [3, 2, 1, 1]);
  assert.ok(esikte(p(4, 'hemen'), 'kritik'));
});
test('Sınıflanamayan kayıt hiçbir alanda gizlenmez', () => {
  assert.ok(!roleUyar(o({ roller: [], oncelik: 'izle' }), 'ag'));
  assert.ok(roleUyar(o({ roller: [], oncelik: 'izle' }), 'hepsi'));
  assert.ok(roleUyar(o({ roller: [], oncelik: 'hemen' }), 'ag'));
  assert.ok(!roleUyar(o({ roller: ['yazilim'] }), 'ag'));
});
test('Son tarih, telefonun takvim gününe göre sayılır', () => {
  assert.equal(gunFarki('2026-12-31', simdi), 0);
  assert.equal(gunFarki('2027-01-02', simdi), 2);
  const l = sonTarihler([o({ son: '2027-01-02' }), o({ son: '2026-12-31' }), o({ son: '2026-12-30' }), o({})], simdi);
  assert.deepEqual(l.map((x) => x.gun), [0, 2]);
});
test('Arama ve dizin', () => {
  const a = [o({ id: 'CVE-2026-1', urun: 'Citrix NetScaler' })];
  assert.equal(ara(a, 'netscaler citrix').length, 1);
  assert.deepEqual(dizinAra([['CVE-2026-1', 'x', 'izle', ''], ['CVE-2026-2', 'x', 'izle', '']], a, () => true).map((x) => x[0]), ['CVE-2026-2']);
});
test('Biçimler ve rehber', () => {
  assert.equal(kisaTarih('2027-01-02', 'tr'), '2 Oca 2027');
  assert.equal(yuzde(0.697, 'tr'), '%70');
  assert.equal(yuzde(0.0123, 'en'), '1.2%');
  assert.equal(rehberBul(['CWE-502'], 'tr').ad, 'Güvensiz seri çözme');
  assert.equal(rehberBul(['CWE-9999'], 'en').ad, '');
});

test('Liste güne, gün içinde kritikten ortaya dizilir; istismar edilen önde', () => {
  const g = gunlere([
    o({ id: 'orta', cvss: 5, oncelik: 'izle' }), o({ id: 'y9', cvss: 8.9, oncelik: 'planla' }), o({ id: 'yKev', cvss: 7.2 }), o({ id: 'k', cvss: 9, oncelik: 'planla' }),
    o({ id: 'dun', cvss: 10, tarih: '2026-12-29' }), o({ id: 'puansizKev' }), o({ id: 'puansiz', oncelik: 'planla' }),
  ]);
  assert.deepEqual(g.map((x) => x.tarih), ['2026-12-30', '2026-12-29']);
  assert.deepEqual(g[0].siddetler.map((x) => [x.siddet, x.kayitlar.map((k) => k.id)]), [['kritik', ['puansizKev', 'k']], ['yuksek', ['yKev', 'y9']], ['orta', ['orta']], ['puansiz', ['puansiz']]]);
});

test('Türkçede SGB kaydı kendi önceliğinde öne geçer, istismar edileni geçmez; düşük puan ayrı grupta', () => {
  const l = [o({ id: 'a', cvss: 8.8, oncelik: 'planla' }), o({ id: 'sgb', cvss: 7.5, oncelik: 'planla', kaynaklar: ['sgb', 'cve'] }), o({ id: 'kev', cvss: 7.1 }), o({ id: 'd', cvss: 2.1, oncelik: 'izle' })];
  assert.deepEqual(gunlere(l, true)[0].siddetler.map((x) => [x.siddet, x.kayitlar.map((k) => k.id)]), [['yuksek', ['kev', 'sgb', 'a']], ['dusuk', ['d']]]);
  assert.deepEqual(gunlere(l)[0].siddetler[0].kayitlar.map((k) => k.id), ['kev', 'a', 'sgb']);
});

test('Destek: yalnızca ad birebir ve dal kesinse konuşur', () => {
  const l: DestekUrun[] = [
    { ad: 'FortiOS', no: 'fortios', t: [], l: [['7.2', '2026-09-30', 1, ''], ['7', '2030-01-01', 0, ''], ['7.6', '2030-01-25', 0, '']] },
    { ad: 'Microsoft Windows', no: 'windows', t: [], l: [['11-24h2-e', '2027-10-12', 0, '']] },
  ];
  assert.deepEqual(destekBak('fortios', '7.2.4', l, simdi), { no: 'fortios', dal: '7.2', tarih: '2026-09-30', bitti: true });
  assert.equal(destekBak('FortiOS', '7.6.1', l, simdi)!.bitti, false);
  assert.equal(destekBak('FortiOS', '7.20.1', l, simdi)!.dal, '7');
  assert.equal(destekBak('Forti', '7.2.4', l, simdi), null);
  assert.equal(destekBak('Windows', '11', l, simdi), null);
  assert.equal(destekBak('FortiOS', '9.0', l, simdi), null);
  assert.equal(destekBak('FortiOS', '7.2', null, simdi), null);
});
test('Bildirim ancak kesin etkilenmeyen sürümde susar', () => {
  const y = [o({ id: 'CVE-2026-1', urun: 'Fortinet FortiOS' })];
  const tablo = { 'CVE-2026-1': [{ s: 'Fortinet', u: 'FortiOS', v: 'h' as const, a: [[1, '7.4.0', '7.4.5', ''] as [1, string, string, string]] }] };
  const n = (iz: string[], s: Record<string, string>, t: any = tablo) => haberAyir(y, izlemeler({ izlenen: iz, surumler: s, dagitimlar: {}, acik: {} }), { surum: t, paket: null }).haber.length;
  assert.equal(n(['FortiOS'], { fortios: '7.4.6' }), 0);
  assert.equal(n(['FortiOS'], { fortios: '7.4.1' }), 1);
  // Sürümsüz ikinci izleme, belirsiz sonuç ve alınamayan tablo susturmaz.
  assert.equal(n(['FortiOS', 'Fortinet'], { fortios: '7.4.6' }), 1);
  assert.equal(n(['FortiOS'], { fortios: '7.4.6' }, {}), 1);
  assert.equal(n(['FortiOS'], { fortios: '7.4.6' }, null), 1);
  assert.equal(n(['Cisco'], {}), 0);
});
test('Haftalık özet: yedi gün, yaklaşan son tarihler, Türkiye saatiyle pazartesi 09:00', () => {
  const z = haftaOzeti([o({ id: 'a', tarih: '2027-01-03', cvss: 9.8, son: '2027-01-05' }), o({ id: 'b', tarih: '2026-12-28', cvss: 7.5, oncelik: 'planla' }), o({ id: 'c', tarih: '2026-12-27', cvss: 9, son: '2027-01-03' })], '2027-01-03');
  assert.deepEqual([z.bas, z.toplam, z.kritik, z.yuksek], ['2026-12-28', 2, 1, 1]);
  assert.deepEqual([z.istismar.map((x) => x.id), z.tarihler.map((x) => x.id)], [['a'], ['a']]);
  assert.equal(bitenHafta(new Date('2027-01-04T05:59:00Z')), null);
  assert.equal(bitenHafta(new Date('2027-01-04T06:00:00Z')), '2027-01-03');
  assert.equal(bitenHafta(new Date('2027-01-05T08:00:00Z')), null);
});
test('Öneri e-postası: iki dilde de konu "Yama Vakti" içerir, Türkçe harfler korunur', () => {
  for (const d of ['tr', 'en'] as const) assert.match(STRINGS[d].fbSubject, /Yama Vakti/);
  const u = new URL(epostaBaglantisi('Yama Vakti: İstek', ' Şu & bu? ', ['Yama Vakti 1.0.0', '']));
  assert.equal(u.pathname, 'mustafaakalin123@gmail.com');
  assert.equal(u.searchParams.get('subject'), 'Yama Vakti: İstek');
  assert.equal(u.searchParams.get('body'), 'Şu & bu?\n\n---\nYama Vakti 1.0.0');
});

const duyuru = [
  { no: 'USN-1-1', t: '2026-12-20', c: ['CVE-2026-1', 'CVE-2026-2'], f: [['Ubuntu 24.04 LTS', 'openssh', '1:9.6p1-3ubuntu13.5'], ['Ubuntu 20.04 LTS (Pro)', 'openssh', '1:8.2p1-4ubuntu0.13+esm1']] as [string, string, string][] },
  { no: 'USN-2-1', t: '2026-12-28', c: ['CVE-2026-2', 'CVE-2026-3'], f: [['Ubuntu 24.04 LTS', 'openssh', '1:9.6p1-3ubuntu13.7']] as [string, string, string][] },
];
const paket = paketTablosu(duyuru);
const ssh = (surum: string, x: Partial<Izleme> = {}): Izleme => ({ ad: 'openssh', surum, dagitim: 'ubuntu-24.04', ...x });
test('Dağıtım paketi: duyuru varsa yamalı ya da şu sürüme güncelle, yoksa belirlenemedi', () => {
  const surum = { 'CVE-2026-9': [{ s: 'OpenBSD', u: 'OpenSSH', v: '?' as const, a: [[1, '', '9.9', '']] as [1, string, string, string][] }], 'CVE-2026-8': [{ s: 'OpenBSD', u: 'OpenSSH', v: 'h' as const, a: [[1, '9.8', '9.9', '']] as [1, string, string, string][] }] };
  const b = (id: string, v: string, x?: Partial<Izleme>) => hukumBul(id, 'OpenBSD OpenSSH', [ssh(v, x)], { surum, paket })?.sonuc;
  assert.deepEqual(b('CVE-2026-1', '1:9.6p1-3ubuntu13.5'), { durum: 'etkilenmiyor', duyuru: 'USN-1-1' });
  // İkinci duyuru aynı açığı yeniden düzeltti; ilk düzeltme yetmez.
  assert.deepEqual(b('CVE-2026-2', '1:9.6p1-3ubuntu13.5'), { durum: 'etkileniyor', duzeltilen: '1:9.6p1-3ubuntu13.7', duyuru: 'USN-2-1' });
  assert.equal(b('CVE-2026-1', '1:8.2p1-4ubuntu0.13', { dagitim: 'ubuntu-20.04' })!.pro, true);
  // Duyurusu olmayan açık: üretici sürümü etkileniyor dese de kesin konuşulmaz; etkilenmiyorsa söylenir.
  assert.equal(b('CVE-2026-9', '1:9.6p1-3ubuntu13.7')!.durum, 'belirsiz');
  assert.equal(b('CVE-2026-8', '1:9.6p1-3ubuntu13.7')!.durum, 'etkilenmiyor');
  assert.equal(hukumBul('CVE-2026-1', 'OpenSSH', [ssh('1:9.6p1-3ubuntu13.5')], { surum, paket: null }), undefined);
  const rh = (x: Izleme) => hukumBul('CVE-2026-7', 'Red Hat Enterprise Linux 10 | libqb', [x], { surum: {}, paket });
  assert.equal(rh({ ad: 'linux', surum: '6.8.0-60.63', dagitim: 'ubuntu-24.04' }), undefined);
  assert.equal(rh({ ad: 'linux', surum: '6.8' })!.sonuc.durum, 'belirsiz');
  // Adı geçmese de dağıtımın duyurusu kaydı yakalar. Tablo yoksa bildirim susmaz.
  const y = [o({ id: 'CVE-2026-1', urun: 'baska' })];
  assert.equal(haberAyir(y, [ssh('1:9.6p1-3ubuntu13.1')], { surum, paket }).haber.length, 1);
  assert.equal(haberAyir(y, [ssh('1:9.6p1-3ubuntu13.5')], { surum, paket }).susan.length, 1);
  assert.equal(haberAyir([o({ id: 'CVE-2026-1', urun: 'OpenSSH' })], [ssh('1:9.6p1-3ubuntu13.5')], { surum, paket: null }).haber.length, 1);
});
test('İnternete açık ürün bir basamak yükselir; "hemen" yalnızca doğrulanmış saldırıdır', () => {
  const t = { surum: {}, paket };
  const s = (x: Partial<Ozet>, iz: Izleme[] = [{ ad: 'nginx', acik: true }]) => acikSeviye(o({ id: 'CVE-2026-1', urun: 'nginx', ...x }), 'nginx', iz, t);
  assert.deepEqual(s({ oncelik: 'izle' }), { acik: true, seviye: 'planla' });
  assert.equal(s({ oncelik: 'planla' }).seviye, 'hafta');
  assert.equal(s({ oncelik: 'hafta' }).seviye, 'hafta');
  assert.equal(s({ oncelik: 'planla', yerel: 1 }).seviye, 'planla');
  assert.deepEqual(s({ oncelik: 'planla' }, [{ ad: 'nginx' }]), { acik: false, seviye: 'planla' });
  assert.equal(acikSeviye(o({ id: 'CVE-2026-1', oncelik: 'planla' }), 'openssh', [ssh('1:9.6p1-3ubuntu13.5', { acik: true })], t).acik, false);
  const h = haberAyir([o({ id: 'a', urun: 'cisco' }), o({ id: 'b', urun: 'nginx' })], [{ ad: 'cisco' }, { ad: 'nginx', acik: true }], t).haber;
  assert.deepEqual(h.map((x) => x.id), ['b', 'a']);
});
test('Tarama: öncekiyle fark ve nedeni; listeden düşen kayıt "kapandı" sayılmaz', () => {
  const akis = ['1', '2', '3'].map((n) => o({ id: `CVE-2026-${n}`, urun: 'OpenSSH', oncelik: 'planla' }));
  const yap = (v: string, x: any = {}) => taramaYap({ akis, dizin: [], uretim: 'v1', izleme: [ssh(v)], isler: {}, tablo: { surum: {}, paket }, simdi: 't', ...x });
  const a = yap('1:9.6p1-3ubuntu13.1');
  assert.deepEqual([a.e.map((z) => z[0]), a.y, a.k, a.h], [['CVE-2026-3', 'CVE-2026-2', 'CVE-2026-1'], null, [], 0]);
  const n = (t: ReturnType<typeof yap>) => Object.fromEntries(t.k.map((z) => [z[0].slice(-1), z[2]]));
  const b = yap('1:9.6p1-3ubuntu13.5', { onceki: a, isler: { 'CVE-2026-3': { is: 'yapildi', tarih: '' } } });
  assert.deepEqual([b.e.length, b.y, n(b)], [1, [], { 1: 'sonuc', 3: 'isaret' }]);
  assert.deepEqual(n(yap('1:9.6p1-3ubuntu13.1', { onceki: a, akis: akis.slice(1) })), { 1: 'liste' });
  assert.deepEqual(n(yap('1:9.6p1-1ppa1', { onceki: a })), { 1: 'belirsiz', 2: 'belirsiz', 3: 'belirsiz' });
  assert.deepEqual(n(yap('1', { onceki: a, izleme: [{ ad: 'nginx', surum: '1.2' }] })), { 1: 'izleme', 2: 'izleme', 3: 'izleme' });
  assert.deepEqual(yap('1:9.6p1-3ubuntu13.1', { onceki: b }).y, ['CVE-2026-3', 'CVE-2026-1']);
  // Değişmeyen sonuç geçmişi doldurmaz, son farkı da silmez.
  const c = yap('1:9.6p1-3ubuntu13.5', { onceki: b, isler: { 'CVE-2026-3': { is: 'yapildi', tarih: '' } } });
  const l = taramaEkle([b, a], c);
  assert.deepEqual([l.length, l[0].k.length], [2, 2]);
  const cok = { ...a, e: Array.from({ length: 900 }, (_, i): [string, string, 'izle'] => [`x${i}`, 'u', 'izle']), n: 900, y: ['x899'] };
  const ks = taramaEkle([cok], yap('1:9.6p1-3ubuntu13.1', { onceki: a, uretim: 'v2', isler: { 'CVE-2026-3': { is: 'yapildi', tarih: '' } } }))[1];
  assert.deepEqual([ks.n, ks.e.length, ks.e.at(-1)![0]], [900, 201, 'x899']);
  assert.equal(taramaEkle([b, a], yap('1:9.6p1-3ubuntu13.1', { onceki: b })).length, 3);
});
