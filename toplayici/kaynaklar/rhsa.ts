import type { BildirimBag } from '../../src/tur';
import { json } from '../ag';
import { iso } from '../metin';

/** Red Hat güvenlik güncellemeleri (CC BY 4.0): CVE'nin hangi RHSA ile kapandığı. Yeni kayıt açmaz, eldeki CVE'ye bağlanır. */
export type Rhsa = { bag: BildirimBag; cve: string[] };
const DERECE: Record<string, string> = { critical: 'Critical', important: 'Important', moderate: 'Moderate', low: 'Low' };
export function rhsaOku(l: any): Rhsa[] {
  if (!Array.isArray(l)) throw new Error('RHSA biçimi değişmiş');
  return l
    .filter((a) => /^RHSA-\d{4}:\d+$/.test(a.RHSA ?? ''))
    .map((a) => ({
      bag: { kaynak: 'rhsa' as const, no: a.RHSA, baslik: `Red Hat ${DERECE[String(a.severity).toLowerCase()] ?? ''}`.trim(), url: `https://access.redhat.com/errata/${a.RHSA}`, tarih: iso(a.released_on) },
      cve: (a.CVEs ?? []).filter((x: any) => /^CVE-\d{4}-\d{4,}$/.test(x)),
    }));
}
const SAYFA = 500;
export async function rhsaGetir(sonra: string): Promise<Rhsa[]> {
  const hepsi: Rhsa[] = [];
  // Süzgeç gün duyarlıdır; sınırdaki gün yeniden okunur, yinelenen bağ birleştirmede tekilleşir.
  for (let i = 1; i <= 8; i++) {
    const l = await json<any[]>(`https://access.redhat.com/hydra/rest/securitydata/csaf.json?after=${sonra.slice(0, 10)}&per_page=${SAYFA}&page=${i}`);
    hepsi.push(...rhsaOku(l));
    if (l.length < SAYFA) break;
  }
  return hepsi;
}
