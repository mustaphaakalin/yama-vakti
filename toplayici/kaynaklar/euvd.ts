import { json } from '../ag';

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
export const euvdGetir = async () => euvdOku(await json(API));
