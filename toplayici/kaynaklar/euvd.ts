import { bekle, json } from '../ag';

/** Avrupa Birliği zafiyet veritabanı. Yalnızca CVE'de olmayanı alırız: "istismar edildi" bilgisi ve EUVD numarası. */
const API = 'https://euvdservices.enisa.europa.eu/api/exploitedvulnerabilities';
export type Euvd = { cve: string; id: string; istismar: string };
export function euvdOku(d: any): Euvd[] {
  const l = Array.isArray(d) ? d : d?.items;
  if (!Array.isArray(l)) throw new Error('EUVD biçimi değişmiş');
  return l.flatMap((x: any) => {
    const t = Date.parse(`${x.exploitedSince} UTC`);
    if (Number.isNaN(t) || /false positive|\brejected\b/i.test(x.description ?? '')) return [];
    return String(x.aliases ?? '').split('\n').filter((a) => /^CVE-\d{4}-\d+$/.test(a)).map((cve) => ({ cve, id: String(x.id), istismar: new Date(t).toISOString().slice(0, 10) }));
  });
}
/** Son eklenen birkaç kayıt; her çalışmada istenir. */
export const euvdGetir = async () => euvdOku(await json(API));
/** Kataloğun tamamı (yaklaşık 2000 kayıt, 20 sayfa). Sunucuyu yormamak için günde birkaç kez, sayfa sayfa alınır. */
export async function euvdHepsi(): Promise<Euvd[]> {
  const l: Euvd[] = [];
  for (let s = 0; s < 60; s++) {
    const d = await json(`https://euvdservices.enisa.europa.eu/api/search?exploited=true&size=100&page=${s}`);
    l.push(...euvdOku(d));
    if (!d.items.length || (s + 1) * 100 >= Number(d.total)) return l;
    await bekle(400);
  }
  throw new Error('EUVD sayfaları bitmedi');
}
