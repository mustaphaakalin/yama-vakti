import { kisaTarih, onda, yuzde } from '../src/bicim';
import { STRINGS, type Lang } from '../src/i18n';
import type { Akis, Bildirim, Ozet } from '../src/tur';
import { guvenliUrl, kes } from './metin';

export const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export type Ileti = { anahtarlar: string[]; yazi: string };
const bag = (ad: string, url: string) => (guvenliUrl(url) ? `<a href="${html(url)}">${html(ad)}</a>` : html(ad));
const cve = (id: string) => bag(id, id.startsWith('GHSA') ? `https://github.com/advisories/${id}` : `https://www.cve.org/CVERecord?id=${id}`);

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
    return { anahtarlar: l.map((k) => k.id), yazi: [`<b>${html(t.seviye.hemen)}: ${html(ad)}</b>`, html(t.neden[l[0].nedenler[0]]), '', satir.join('\n\n'), '', son && html(t.due(kisaTarih(son, dil))), `${t.sources}: ${html(kaynak)}`].filter((x) => x !== undefined).join('\n') };
  });
  // SGB metinleri Türkçedir; İngilizce kanala gönderilmez.
  const sgb = dil === 'tr' ? bildirimler.filter((b) => b.kaynak === 'sgb' && !gonderilen.has(b.no)).reverse().map((b): Ileti => ({ anahtarlar: [b.no], yazi: `<b>SGB: ${html(b.baslik)}</b>\n${bag(b.no, b.url)}, ${t.cveCount(b.cve.length)}, ${kisaTarih(b.tarih, dil)}${b.cozum ? `\n\n${html(kes(b.cozum, 400))}` : ''}` })) : [];
  return [...acil, ...sgb];
}
