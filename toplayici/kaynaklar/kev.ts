import type { Kayit } from '../../src/tur';
import { json } from '../ag';

const ADRES = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
/** CISA'nın aynı kataloğu yayımladığı kendi GitHub deposu; asıl adres yanıt vermezse kullanılır. */
const YEDEK = 'https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json';

export type Kev = { id: string; kev: NonNullable<Kayit['kev']>; satici: string; urun: string; aciklama: string };
export function kevOku(d: any): Kev[] {
  if (!Array.isArray(d?.vulnerabilities)) throw new Error('KEV biçimi değişmiş');
  return d.vulnerabilities.map((v: any) => ({
    id: v.cveID,
    satici: String(v.vendorProject ?? '').trim(),
    urun: String(v.product ?? '').trim(),
    aciklama: String(v.shortDescription ?? ''),
    kev: {
      eklendi: v.dateAdded,
      son: v.dueDate,
      ad: String(v.vulnerabilityName ?? ''),
      eylem: String(v.requiredAction ?? ''),
      fidye: v.knownRansomwareCampaignUse === 'Known',
      adli: v.forensicTriage === 'Yes',
    },
  }));
}
export const kevGetir = async () => kevOku(await json(ADRES).catch(() => json(YEDEK)));
