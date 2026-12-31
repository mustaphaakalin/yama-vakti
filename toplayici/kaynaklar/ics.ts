import type { Bildirim } from '../../src/tur';
import { getir, json, sirayla } from '../ag';
import { guvenliUrl, kes } from '../metin';

/** CISA endüstriyel kontrol sistemi ve tıbbi cihaz uyarıları, CSAF biçiminde. */
const KOK = 'https://raw.githubusercontent.com/cisagov/CSAF/develop/csaf_files/OT/white/';
export function icsOku(d: any): Bildirim {
  const no = String(d.document.tracking.id);
  const satici = (d.product_tree?.branches ?? []).find((b: any) => b.category === 'vendor')?.name ?? '';
  const baslik = String(d.document.title);
  const url = (d.document.references ?? []).map((r: any) => r.url).find((u: string) => guvenliUrl(u) && /^https:\/\/www\.cisa\.gov\/news-events\/ics/.test(u));
  return {
    kaynak: 'ics',
    no,
    baslik: kes(baslik.toLowerCase().includes(String(satici).toLowerCase()) ? baslik : `${satici} ${baslik}`, 180),
    tarih: String(d.document.tracking.initial_release_date).slice(0, 10),
    url: url ?? `https://www.cisa.gov/news-events/ics-advisories/${no.toLowerCase()}`,
    cve: [...new Set<string>((d.vulnerabilities ?? []).map((v: any) => v.cve).filter(Boolean))],
  };
}
export async function icsGetir(sonra: string): Promise<Bildirim[]> {
  const csv = await (await getir(`${KOK}changes.csv`)).text();
  const yol = [...csv.matchAll(/^"(\d{4}\/[a-z0-9-]+\.json)","([^"]+)"/gm)].filter((m) => m[2] > sonra).map((m) => m[1]);
  const { sonuc, hata } = await sirayla(yol, 8, async (y) => icsOku(await json(KOK + y)));
  if (hata && !sonuc.length) throw new Error('ICS bildirimleri indirilemedi');
  return sonuc;
}
