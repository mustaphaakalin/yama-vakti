import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kisaTarih, yuzde } from '../src/bicim';
import { destekBak, type DestekUrun } from '../src/destek';
import { epostaBaglantisi } from '../src/eposta';
import { haberAyir } from '../src/hukum';
import { bitenHafta, haftaOzeti } from '../src/ozet';
import { STRINGS } from '../src/i18n';
import { rehberBul } from '../src/rehber';
import { ara, dizinAra, eslesir, gunFarki, gunlere, izlenenler, roleUyar, sonTarihler } from '../src/suz';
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
  const n = (iz: string[], s: Record<string, string>, t: any = tablo) => haberAyir(y, iz, s, t).haber.length;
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
