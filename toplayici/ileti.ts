import { kisaTarih, onda, yuzde } from '../src/bicim';
import { STRINGS, type Lang } from '../src/i18n';
import { haftaOzeti, type GunOzeti } from '../src/ozet';
import { siddet, SITE } from '../src/suz';
import type { Akis, Bildirim, Ozet } from '../src/tur';
import { guvenliUrl, kes } from './metin';

export const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export type Ileti = { anahtarlar: string[]; yazi: string };
const bag = (ad: string, url: string) => (guvenliUrl(url) ? `<a href="${html(url)}">${html(ad)}</a>` : html(ad));
const cve = (id: string) => bag(id, id.startsWith('GHSA') ? `https://github.com/advisories/${id}` : `https://www.cve.org/CVERecord?id=${id}`);

/** Pazartesi özeti. Anahtarı haftanın son günüdür; aynı hafta ikinci kez gitmez. */
export function ozetIleti(akis: Akis, son: string, dil: Lang): Ileti {
  const t = STRINGS[dil];
  const o = haftaOzeti(akis.kayitlar, son);
  const liste = (l: Ozet[], ek: (k: Ozet) => string) => [...l.slice(0, 7).map((k) => `• ${html(kes(k.urun, 70))}: ${cve(k.id)}${ek(k)}`), ...(l.length > 7 ? [t.weekMore(l.length - 7)] : [])];
  return {
    anahtarlar: [`hafta-${son}`],
    yazi: [
      `<b>${t.week}: ${t.weekRange(kisaTarih(o.bas, dil), kisaTarih(o.son, dil))}</b>`, t.weekSum(o.toplam, o.kritik, o.yuksek), '',
      ...(o.istismar.length ? [`<b>${t.weekExploited} (${o.istismar.length})</b>`, ...liste(o.istismar, (k) => (k.cvss === undefined ? '' : `, CVSS ${onda(k.cvss, dil)}`))] : [t.weekNoExploited]),
      ...(o.tarihler.length ? ['', `<b>${t.weekDue}</b>`, ...liste(o.tarihler, (k) => `, ${kisaTarih(k.son!, dil)}`)] : []),
      '', bag(t.app, SITE),
    ].join('\n'),
  };
}
/** Akşam özeti. Kritikler ürün başına bir satırdır; bağlantılar sitedeki kaydı açar. */
export function gunIleti(o: GunOzeti, gun: string, dil: Lang): Ileti {
  const t = STRINGS[dil];
  const satir = (k: Ozet) => `• ${html(kes(k.urun, 70))}: ${bag(k.id, `${SITE}/#${k.id}`)}${k.cvss === undefined ? '' : `, CVSS ${onda(k.cvss, dil)}`}`;
  const urunler = new Set<string>();
  const ilk = o.kritikler.filter((k) => !urunler.has(k.urun) && urunler.add(k.urun)).slice(0, 5);
  const blok = (baslik: string, l: Ozet[], kalan: number) => (l.length ? ['', `<b>${baslik}</b>`, ...l.map(satir), ...(kalan ? [t.weekMore(kalan)] : [])] : []);
  return {
    anahtarlar: [`gun-${gun}`],
    yazi: [
      `<b>${t.day}: ${kisaTarih(gun, dil)}</b>`, t.weekSum(o.toplam, o.kritik, o.yuksek),
      ...(o.istismar.length ? blok(`${t.weekExploited} (${o.istismar.length})`, o.istismar.slice(0, 7), Math.max(0, o.istismar.length - 7)) : ['', t.dayNoExploited]),
      ...blok(t.dayCritical, ilk, o.kritikler.length - ilk.length),
      '', bag(t.app, SITE),
    ].join('\n'),
  };
}
/** Aynı ürünün aynı anda çıkan açıkları tek iletide toplanır; kanal art arda mesajla dolmaz. */
export function iletiler(akis: Akis, bildirimler: Bildirim[], gonderilen: Set<string>, dil: Lang): Ileti[] {
  const t = STRINGS[dil];
  const urun = new Map<string, Ozet[]>();
  for (const k of akis.kayitlar) if (k.oncelik === 'hemen' && !gonderilen.has(k.id)) urun.set(k.urun, [...(urun.get(k.urun) ?? []), k]);
  const acil = [...urun].map(([ad, l]): Ileti => {
    const satir = l.slice(0, 8).map((k) => {
      const olcu = [k.cvss !== undefined ? `CVSS ${onda(k.cvss, dil)}` : t.noCvss, k.epss !== undefined && `EPSS ${yuzde(k.epss, dil)}`].filter(Boolean).join(', ');
      return `${html(kes(k.baslik, 200))}\n${cve(k.id)}, ${olcu}`;
    });
    if (l.length > 8) satir.push(`+${l.length - 8}`);
    const son = l.map((k) => k.son).filter(Boolean).sort()[0];
    const kaynak = [...new Set(l.flatMap((k) => k.kaynaklar))].map((x) => t.kaynak[x]).join(', ');
    return { anahtarlar: l.map((k) => k.id), yazi: [`<b>${html(t.seviye.hemen)}: ${html(ad)}</b>`, html(t.neden[l[0].nedenler[0]]), '', satir.join('\n\n'), '', son && html(t.due(kisaTarih(son, dil))), `${t.sources}: ${html(kaynak).replace('CVE.org', bag('CVE.org', 'https://www.cve.org'))}`].filter((x) => x !== undefined).join('\n') };
  });
  // SGB metinleri Türkçedir; İngilizce kanala gönderilmez.
  const eldeki = new Map(akis.kayitlar.map((k) => [k.id, k]));
  const sgbYazi = (b: Bildirim) => {
    const l = b.cve.slice(0, 5).map((id) => {
      const k = eldeki.get(id);
      return `${cve(id)}${k?.cvss !== undefined ? `, CVSS ${onda(k.cvss, dil)} (${t.siddet[siddet(k)].toLocaleLowerCase('tr')})` : k ? `, ${t.siddet.puansiz.toLocaleLowerCase('tr')}` : ''}`;
    });
    if (b.cve.length > 5) l.push(t.weekMore(b.cve.length - 5));
    const ilk = b.cve.find((id) => eldeki.has(id));
    return [
      `<b>SGB: ${html(b.baslik)}</b>`, `${bag(b.no, b.url)}, ${b.cve.length ? '' : `${t.cveCount(0)}, `}${kisaTarih(b.tarih, dil)}`,
      ...l, ...(b.cozum ? ['', html(kes(b.cozum, 400))] : []), ...(ilk ? ['', bag('Yama Vakti’nde aç', `${SITE}/#${ilk}`)] : []),
    ].join('\n');
  };
  const sgb = dil === 'tr' ? bildirimler.filter((b) => b.kaynak === 'sgb' && !gonderilen.has(b.no)).reverse().map((b): Ileti => ({ anahtarlar: [b.no], yazi: sgbYazi(b) })) : [];
  return [...acil, ...sgb];
}
