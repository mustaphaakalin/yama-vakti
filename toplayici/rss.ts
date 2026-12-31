import { kisaTarih, onda, yuzde } from '../src/bicim';
import { STRINGS, type Lang } from '../src/i18n';
import type { Akis, Bildirim } from '../src/tur';
import { html } from './ileti';

const SITE = 'https://yamavakti.com';
// XML'de geçersiz denetim karakterleri okuyucunun bütün akışı reddetmesine yol açar.
const x = (s: string) => html(s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, ''));

/** "Hemen" ve "Bu hafta" kayıtları; Türkçede SGB bildirimleri de (yalnızca başlık, numara ve bağlantı). En yeni 150 öğe. */
export function rss(akis: Akis, bildirimler: Bildirim[], dil: Lang): string {
  const t = STRINGS[dil];
  const kayit = akis.kayitlar.filter((k) => k.oncelik === 'hemen' || k.oncelik === 'hafta').map((k) => ({
    tarih: k.tarih, acil: k.oncelik === 'hemen' ? 0 : 1,
    // Önceliği yükselen kayıt okuyucuda yeniden görünsün diye anahtarda öncelik de vardır.
    anahtar: `${k.id}:${k.oncelik}`, url: `${SITE}/#${k.id}`, baslik: `${t.seviye[k.oncelik]}: ${k.urun} (${k.id})`,
    yazi: [
      k.baslik, k.nedenler.map((n) => t.neden[n]).join('; '),
      [k.cvss !== undefined ? `CVSS ${onda(k.cvss, dil)}` : t.noCvss, k.epss !== undefined && `EPSS ${yuzde(k.epss, dil)}`].filter(Boolean).join(', '),
      k.son && t.due(kisaTarih(k.son, dil)), `${t.sources}: ${k.kaynaklar.map((s) => t.kaynak[s]).join(', ')}`,
    ].filter(Boolean).join('. ').replace(/\.\. /g, '. '),
  }));
  const sgb = dil === 'tr' ? bildirimler.filter((b) => b.kaynak === 'sgb').map((b) => ({ tarih: b.tarih.slice(0, 10), acil: 2, anahtar: b.no, url: b.url, baslik: `SGB: ${b.baslik}`, yazi: [b.no, b.cve.slice(0, 10).join(', ')].filter(Boolean).join('. ') })) : [];
  const l = [...kayit, ...sgb].sort((a, b) => b.tarih.localeCompare(a.tarih) || a.acil - b.acil || a.anahtar.localeCompare(b.anahtar)).slice(0, 150);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${x(t.app)}</title><link>${SITE}/</link><description>${x(t.rssDesc)}</description><language>${dil}</language>
<atom:link href="${t.rssUrl}" rel="self" type="application/rss+xml"/><lastBuildDate>${new Date(akis.uretim).toUTCString()}</lastBuildDate><ttl>30</ttl>
${l.map((k) => `<item><title>${x(k.baslik)}</title><link>${x(k.url)}</link><guid isPermaLink="false">${x(k.anahtar)}</guid><pubDate>${new Date(`${k.tarih}T00:00:00Z`).toUTCString()}</pubDate><description>${x(html(k.yazi))}</description></item>`).join('\n')}
</channel></rss>
`;
}
