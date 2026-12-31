import type { Cvss, Kayit } from '../../src/tur';
import { bekle, json } from '../ag';

const API = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
export type Nvd = { id: string; cvss: Cvss[]; cwe: string[]; durum: string };

/** Yalnızca NVD'nin kendi puanı alınır; CNA'nın puanı zaten CVE kaydından gelir, tekrarlanmaz. */
export function nvdOku(c: any): Nvd {
  const cvss = ['cvssMetricV40', 'cvssMetricV31', 'cvssMetricV30'].flatMap((a) =>
    (c.metrics?.[a] ?? [])
      .filter((m: any) => m.source === 'nvd@nist.gov')
      .map((m: any) => ({ puan: m.cvssData.baseScore, surum: String(m.cvssData.version), vektor: m.cvssData.vectorString, kaynak: 'NVD' })),
  );
  const cwe = (c.weaknesses ?? []).flatMap((w: any) => w.description.map((d: any) => d.value)).filter((x: string) => /^CWE-\d+$/.test(x));
  return { id: c.id, cvss, cwe: [...new Set<string>(cwe)], durum: String(c.vulnStatus ?? '') };
}
/** İlk çalışmada yeni yayımlananlar, sonrakilerde son değişenler istenir. */
export async function nvdGetir(sonra: string, ilk: boolean): Promise<Nvd[]> {
  const anahtar = process.env.NVD_API_KEY;
  const t = (s: string) => encodeURIComponent(s.replace('Z', ''));
  const alan = ilk ? 'pub' : 'lastMod';
  const hepsi: Nvd[] = [];
  for (let i = 0, toplam = 1; i < toplam; ) {
    const d = await json(`${API}?${alan}StartDate=${t(sonra)}&${alan}EndDate=${t(new Date().toISOString())}&resultsPerPage=2000&startIndex=${i}`, anahtar ? { apiKey: anahtar } : {});
    hepsi.push(...d.vulnerabilities.map((v: any) => nvdOku(v.cve)));
    toplam = d.totalResults;
    if (!d.vulnerabilities.length) break;
    i += d.vulnerabilities.length;
    if (i < toplam) await bekle(anahtar ? 1000 : 6500);
  }
  return hepsi;
}
export const nvdUygula = (k: Kayit, n: Nvd) => {
  k.cvss = [...k.cvss.filter((c) => c.kaynak !== 'NVD'), ...n.cvss];
  k.cwe = [...new Set([...k.cwe, ...n.cwe])];
  k.nvd = { durum: n.durum };
};
