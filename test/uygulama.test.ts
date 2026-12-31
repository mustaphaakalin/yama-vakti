import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kisaTarih, yuzde } from '../src/bicim';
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
  assert.ok(roleUyar(o({ roller: [] }), 'ag'));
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
