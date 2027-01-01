import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dagitimAdi, dagitimAnahtar, dagitimOku, debKiyas, debMi, kaynakAd, paketAdlari, paketBak, paketOzeti, paketTablosu, ureticiSurumu } from '../src/dagitim';

test('dpkg sırası (dpkg --compare-versions ile aynı)', () => {
  // Her satır küçükten büyüğe.
  for (const l of [
    ['1.0~~', '1.0~~a', '1.0~', '1.0', '1.0a', '1.0+b', '1.0.1'],
    ['1.2-1~deb12u1', '1.2-1', '1.2-1+deb12u1', '1.2-1+deb12u2', '1.2-1+deb12u10', '1.2-2'],
    ['1:9.6p1-3ubuntu13', '1:9.6p1-3ubuntu13.5', '1:9.6p1-3ubuntu13.20', '2:1.0-1'],
    ['3.13-1ubuntu0.2', '3.13-1ubuntu0.2+esm1', '3.13-1ubuntu0.2+esm3', '3.13-1ubuntu0.3'],
    ['6.8.0-9.9', '6.8.0-60.63', '6.8.0-100.100'],
  ]) l.forEach((a, i) => l.forEach((b, j) => assert.equal(Math.sign(debKiyas(a, b)), Math.sign(i - j), `${a} ${b}`)));
  assert.equal(debKiyas('0:1.0-1', '1.0-1'), 0);
  assert.equal(debKiyas('1.00-1', '1.0-1'), 0);
});
test('Yamalı yalnızca dağıtımın kendi paketinde denir', () => {
  const b = (v: string, f: string, d = 'ubuntu-24.04', p = 'x') => paketBak(v, f, d, p);
  assert.equal(b('1:9.6p1-3ubuntu13.5', '1:9.6p1-3ubuntu13.5'), 'yamali');
  assert.equal(b('1:9.6p1-3ubuntu13.20', '1:9.6p1-3ubuntu13.5'), 'yamali');
  assert.equal(b('1:9.6p1-3ubuntu13', '1:9.6p1-3ubuntu13.5'), 'guncelle');
  assert.equal(b('16.11-0ubuntu0.24.04.1', '16.10-0ubuntu0.24.04.1'), 'yamali');
  assert.equal(b('6.8.0-63.66', '6.8.0-60.63'), 'yamali');
  assert.equal(b('1.18.0-6ubuntu14.10', '1.18.0-6ubuntu14.8', 'ubuntu-22.04'), 'yamali');
  assert.equal(b('1:9.2p1-2+deb12u7+b1', '1:9.2p1-2+deb12u7', 'debian-12'), 'yamali');
  assert.equal(b('140.6.0esr-1~deb12u1', '140.5.0esr-1~deb12u1', 'debian-12'), 'yamali');
  assert.equal(b('6.1.180-1', '6.1.176-1', 'debian-12'), 'yamali');
  // Adı ile sürümü başka paketlerden: büyük sürüm yamalı sayılmaz.
  assert.equal(b('5.15.0-1080.87', '5.15.0-217.227', 'ubuntu-22.04', 'linux'), 'belirsiz');
  assert.equal(b('6.8.0-60.63~22.04.1', '5.15.0-217.227', 'ubuntu-22.04', 'linux'), 'belirsiz');
  assert.equal(b('5.15.0-217.227', '5.15.0-1127.134', 'ubuntu-22.04', 'linux-aws'), 'belirsiz');
  assert.equal(b('5.15.0-1128.135', '5.15.0-1127.134', 'ubuntu-22.04', 'linux-aws'), 'yamali');
  assert.equal(b('8.3.6-0ubuntu0.22.04.1', '8.1.2-1ubuntu2.26', 'ubuntu-22.04', 'php8.1'), 'belirsiz');
  assert.equal(b('141.0+build1-0ubuntu0.22.04.1', '140.0+build1-0ubuntu0.22.04.1', 'ubuntu-22.04', 'firefox'), 'yamali');
  assert.equal(b('6.1.180+1', '6.1.176-1', 'debian-12', 'linux-signed-amd64'), 'yamali');
  assert.equal(b('6.1.170+1', '6.1.176-1', 'debian-12', 'linux-signed-amd64'), 'guncelle');
  assert.equal(b('5.15.0-1080.87', '5.15.0-1127.134', 'ubuntu-22.04', 'linux-signed-aws'), 'guncelle');
  // Sürümü büyük ama başka yerden gelen, eksik yazılan ya da başka dağıtım sürümünün paketi.
  for (const [v, f, d] of [
    ['1.27.0-1~noble', '1.24.0-2ubuntu7.5'], ['1.24.0-3', '1.24.0-2ubuntu7.5'], ['16.12-1.pgdg24.04+1', '16.10-0ubuntu0.24.04.1'], ['8.1.34-1+ubuntu22.04.1+deb.sury.org+1', '8.1.2-1ubuntu2.26', 'ubuntu-22.04'],
    ['9.6p1-3ubuntu13.5', '1:9.6p1-3ubuntu13.5'], ['9.9p2', '9.6p1-3ubuntu13.5'], ['1.2-0ubuntu0.26.04.1', '1.1-0ubuntu0.24.04.1'], ['1.5-1~bpo12+1', '1.2-1+deb12u1', 'debian-12'], ['1.5-1+deb13u1', '1.2-1+deb12u1', 'debian-12'],
    ['6.12.9-1', '6.1.176-1', 'debian-12'], ['latest', '1.0-1'], ['', '1.0-1'],
  ]) assert.equal(b(v, f, d), 'belirsiz', v);
});
test('Dağıtım adları, paket adları ve üretici sürümü', () => {
  assert.deepEqual(dagitimAnahtar('Ubuntu 20.04 LTS (Pro)'), ['ubuntu-20.04', 1]);
  assert.deepEqual(dagitimAnahtar('Debian 12'), ['debian-12', 0]);
  assert.deepEqual(['ubuntu-24.04', 'ubuntu-25.10', 'debian-12'].map(dagitimAdi), ['Ubuntu 24.04 LTS', 'Ubuntu 25.10', 'Debian 12']);
  for (const [a, b] of [['Ubuntu 24.04 LTS', 'ubuntu-24.04'], ['debian:12', 'debian-12'], ['debian-12.9', 'debian-12'], ['ubuntu', null], ['ubuntu-24', null], ['rhel-9', null]]) assert.equal(dagitimOku(a!), b);
  assert.ok(paketAdlari('postgresql-16').includes('postgresql') && paketAdlari('linux-aws-6.8').includes('linux') && paketAdlari('php8.1').includes('php') && paketAdlari('apache2').includes('apache http server'));
  assert.deepEqual(['2:4.17.12+dfsg-0+deb12u5', '1:9.6p1-3ubuntu13.5', '140.5.0esr-1~deb12u1'].map(ureticiSurumu), ['4.17.12', '9.6p1', '140.5.0']);
  assert.deepEqual(['linux-signed-aws', 'linux-signed', 'linux-signed-amd64', 'linux-signed-hwe-6.8', 'openssh'].map(kaynakAd), ['linux-aws', 'linux', 'linux', 'linux-hwe-6.8', 'openssh']);
  assert.ok(!debMi('1.0; rm') && !debMi('a1') && debMi('2.0.13'));
});
test('Tablo: aynı açık için yüksek sürüm, eşitlikte Pro olmayan; özet küçülür ama en yeni güncelleme kalır', () => {
  const t = paketTablosu([
    { no: 'USN-2-1', t: '2026-12-02', c: ['CVE-2026-1'], f: [['Ubuntu 24.04 LTS', 'x', '1.0-1ubuntu0.2']] },
    { no: 'USN-1-1', t: '2026-12-01', c: ['CVE-2026-1', 'CVE-2026-2'], f: [['Ubuntu 24.04 LTS', 'x', '1.0-1ubuntu0.1', ['CVE-2026-1', 'CVE-2026-2']]] },
    { no: 'USN-3-1', t: '2026-12-03', c: ['CVE-2026-1'], f: [['Ubuntu 24.04 LTS (Pro)', 'x', '1.0-1ubuntu0.2']] },
  ]);
  assert.deepEqual(t.x['ubuntu-24.04'], [['1.0-1ubuntu0.2', 'USN-2-1', '2026-12-02', 0, ['CVE-2026-1']], ['1.0-1ubuntu0.1', 'USN-1-1', '2026-12-01', 0, ['CVE-2026-2']]]);
  assert.deepEqual(paketOzeti(t, new Set()).x['ubuntu-24.04'], [['1.0-1ubuntu0.2', 'USN-2-1', '2026-12-02', 0, []]]);
});
