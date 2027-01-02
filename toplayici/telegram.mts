/**
 * Yeni kayıtları Telegram kanalına gönderir. Ne gönderildiği durum/telegram.json içindedir.
 *   npm run telegram              gönderir (TELEGRAM_BOT_TOKEN ve TELEGRAM_KANAL_TR gerekir)
 *   npm run telegram -- --dene    göndermeden son iletileri ekrana yazar
 *   npm run telegram -- --ornek   sınama: en yeni acil kaydı ve son 7 günün özetini gerçekten gönderir, duruma dokunmaz
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Akis, Bildirim } from '../src/tur';
import { bekle } from './ag';
import { bitenGun, bitenHafta, gunOzeti } from '../src/ozet';
import { gunIleti, iletiler, ozetIleti } from './ileti';

const dene = process.argv.includes('--dene');
const ornek = process.argv.includes('--ornek');
const belirtec = process.env.TELEGRAM_BOT_TOKEN ?? '';
const YOL = 'durum/telegram.json';
const oku = <T,>(y: string): T => JSON.parse(readFileSync(y, 'utf8'));
const akis = oku<Akis>('web/veri/akis.json');
const bildirimler = oku<Bildirim[]>('web/veri/bildirimler.json');
let durum: Record<string, string[]> = {};
try { durum = oku(YOL); } catch (e: any) { if (e.code !== 'ENOENT') throw e; }

/** Adreste belirteç vardır; hata iletisine hiçbir zaman adres yazılmaz. */
async function gonder(kanal: string, yazi: string): Promise<boolean> {
  for (let i = 0; i < 3; i++) {
    let r: any;
    try {
      r = await (await fetch(`https://api.telegram.org/bot${belirtec}/sendMessage`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({ chat_id: `@${kanal}`, text: yazi, parse_mode: 'HTML', link_preview_options: { is_disabled: true } }),
      })).json();
    } catch {
      // Yanıt gelmediyse ileti ulaşmış olabilir; yinelememek için yeniden denenmez.
      console.log('::warning::Telegram yanıt vermedi');
      return false;
    }
    if (r.ok) return true;
    if (r.error_code !== 429) { console.log(`::warning::Telegram reddetti: ${r.error_code} ${r.description}`); return false; }
    await bekle(Math.min(r.parameters?.retry_after ?? 30, 60) * 1000);
  }
  return false;
}
for (const dil of ['tr', 'en'] as const) {
  const kanal = process.env[`TELEGRAM_KANAL_${dil.toUpperCase()}`];
  if (!kanal) continue;
  if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(kanal)) throw new Error(`TELEGRAM_KANAL_${dil.toUpperCase()} geçersiz; @ olmadan kanal adı yaz`);
  if (ornek) {
    const x = [...iletiler(akis, [], new Set(), dil).slice(0, 1), ozetIleti(akis, akis.uretim.slice(0, 10), dil)];
    let n = 0;
    for (const y of x) { if (await gonder(kanal, y.yazi)) n++; await bekle(3500); }
    console.log(`${dil}: sınama, ${n}/${x.length} ileti gönderildi`);
    if (n < x.length) process.exitCode = 1;
    continue;
  }
  const l = iletiler(akis, bildirimler, new Set(durum[dil] ?? []), dil);
  const trBugun = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  const gorulen = `gun-${dil}`;
  if (dene) { [gunIleti(gunOzeti(akis.kayitlar, trBugun, durum[gorulen]), trBugun, dil), ozetIleti(akis, akis.uretim.slice(0, 10), dil), ...l.slice(0, 3), ...l.slice(-1)].forEach((x) => console.log(`${x.yazi}\n-----`)); console.log(`${l.length} ileti`); continue; }
  const hafta = bitenHafta(new Date());
  if (hafta && durum[dil] && !durum[dil].includes(`hafta-${hafta}`)) l.unshift(ozetIleti(akis, hafta, dil));
  const gun = bitenGun(new Date());
  const o = gun && durum[dil] && !durum[dil].includes(`gun-${gun}`) ? gunOzeti(akis.kayitlar, gun, durum[gorulen]) : null;
  if (o) l.unshift(gunIleti(o, gun!, dil));
  if (!durum[dil]) {
    // İlk çalışma: eldekiler gönderilmiş sayılır, kanal yüzlerce eski kayıtla açılmaz.
    durum[dil] = l.flatMap((x) => x.anahtarlar);
    console.log(`${dil}: ilk kurulum, ${durum[dil].length} eski kayıt atlandı`);
    continue;
  }
  let n = 0;
  // Telegram kanal başına dakikada 20 iletiye izin verir; artanlar sonraki çalışmaya kalır.
  for (const x of l.slice(0, 15)) {
    if (!(await gonder(kanal, x.yazi))) break;
    durum[dil].push(...x.anahtarlar);
    if (o && x.anahtarlar[0] === `gun-${gun}`) durum[gorulen] = o.gorulen;
    n++;
    await bekle(3500);
  }
  durum[dil] = durum[dil].slice(-5000);
  console.log(`${dil}: ${n} ileti gönderildi, ${l.length - n} bekliyor`);
}
if (!dene && !ornek) { mkdirSync('durum', { recursive: true }); writeFileSync(YOL, JSON.stringify(durum)); }
