import type { Bildirim } from '../../src/tur';
import { bekle, json } from '../ag';
import { cveBul, duz, guvenliUrl, kes } from '../metin';

/** Siber Güvenlik Başkanlığı güvenlik bildirimleri: anahtarsız JSON, en yeni başta, sayfa 0'dan başlar. */
const API = 'https://siberguvenlik.gov.tr/api/incident/index';
const SAYFA = 'https://siberguvenlik.gov.tr/guvenlik-bildirimleri/detay/';

const turkiyeGunu = (s: string) => {
  const t = Date.parse(`${s.slice(0, 19).replace(' ', 'T')}Z`);
  return Number.isNaN(t) ? s.slice(0, 10) : new Date(t + 3 * 36e5).toISOString().slice(0, 10);
};
/** Gövdedeki "Genel Bilgi / Etki / Çözüm / Kaynaklar" başlıklarını ayırır. */
export function bolumler(h: string): Record<string, string> {
  const p = h.split(/<h\d[^>]*>([\s\S]*?)<\/h\d>/i);
  const o: Record<string, string> = {};
  for (let i = 1; i < p.length; i += 2) o[duz(p[i]).toLocaleLowerCase('tr').replace(/[:\s]+$/, '')] = duz(p[i + 1] ?? '');
  return o;
}
export function sgbOku(d: any): Bildirim[] {
  if (!Array.isArray(d?.models)) throw new Error('SGB biçimi değişmiş');
  return d.models.flatMap((m: any) => {
    const slug = String(m.slug ?? '');
    if (!m.title || m.active === false || !/^[a-z0-9-]+$/i.test(slug)) return [];
    const b = bolumler(String(m.desc ?? ''));
    const url = SAYFA + slug;
    if (!guvenliUrl(url)) return [];
    const ad = /^(TR-\d+-\d+)\s*\((.*)\)\s*$/s.exec(String(m.title).trim());
    return [
      {
        kaynak: 'sgb' as const,
        no: ad?.[1] ?? slug.toUpperCase(),
        baslik: ad?.[2]?.trim() ?? String(m.title).trim(),
        // Servis UTC verir, kendi sitesi Türkiye saatini gösterir (07:27 -> 10:27); gün buna göre bulunur.
        tarih: turkiyeGunu(String(m.date ?? '')),
        url,
        cve: cveBul(`${m.title} ${m.desc}`),
        ...(b['etki'] ? { etki: kes(b['etki'], 700) } : {}),
        ...(b['çözüm'] ? { cozum: kes(b['çözüm'], 1200) } : {}),
      },
    ];
  });
}
export async function sgbGetir(sonra: string): Promise<Bildirim[]> {
  const hepsi: Bildirim[] = [];
  for (let s = 0; s < 15; s++) {
    const d = await json(`${API}?page=${s}`, { accept: 'application/json' });
    const l = sgbOku(d);
    hepsi.push(...l);
    if (!l.length || l[l.length - 1].tarih < sonra.slice(0, 10) || s + 1 >= Number(d.pageCount ?? 1)) break;
    await bekle(700);
  }
  return hepsi;
}
