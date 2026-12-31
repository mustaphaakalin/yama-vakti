import type { BildirimBag, Cvss, Paket } from '../../src/tur';
import { getir } from '../ag';
import { guvenliUrl, iso, kes } from '../metin';

/** GitHub Advisory Database: yazılımcının asıl ihtiyacı olan paket adı ve düzeltilen sürüm buradan gelir. */
export type Ghsa = { cve: string | null; bag: BildirimBag; aciklama: string; paketler: Paket[]; cvss: Cvss[]; cwe: string[]; guncel: string };
export function ghsaOku(l: any): Ghsa[] {
  if (!Array.isArray(l)) throw new Error('GHSA biçimi değişmiş');
  return l
    .filter((a) => !a.withdrawn_at && guvenliUrl(a.html_url))
    .map((a) => ({
      cve: a.cve_id ?? null,
      bag: { kaynak: 'ghsa' as const, no: a.ghsa_id, baslik: kes(String(a.summary), 180), url: a.html_url, tarih: iso(a.published_at) },
      aciklama: kes(String(a.description ?? ''), 2400),
      guncel: iso(a.updated_at),
      paketler: (a.vulnerabilities ?? []).slice(0, 12).map((v: any) => ({
        eko: String(v.package?.ecosystem ?? ''),
        ad: String(v.package?.name ?? ''),
        aralik: String(v.vulnerable_version_range ?? ''),
        duzeltilen: v.first_patched_version ? String(v.first_patched_version?.identifier ?? v.first_patched_version) : null,
      })),
      cvss: (['cvss_v4', 'cvss_v3'] as const).flatMap((s) => {
        const c = a.cvss_severities?.[s];
        return c?.vector_string && c.score > 0 ? [{ puan: c.score, surum: /^CVSS:([\d.]+)/.exec(c.vector_string)?.[1] ?? '', vektor: c.vector_string, kaynak: 'GitHub' }] : [];
      }),
      cwe: (a.cwes ?? []).map((c: any) => c.cwe_id),
    }));
}
export async function ghsaGetir(sonra: string): Promise<Ghsa[]> {
  const b: Record<string, string> = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) b.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const hepsi: Ghsa[] = [];
  let url: string | undefined = `https://api.github.com/advisories?type=reviewed&sort=updated&direction=desc&per_page=100&updated=${encodeURIComponent(`>=${sonra.slice(0, 19)}Z`)}`;
  for (let i = 0; url && i < 20; i++) {
    const r: Response = await getir(url, b);
    hepsi.push(...ghsaOku(await r.json()));
    const s = /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('link') ?? '')?.[1];
    // Belirteç yalnızca GitHub'a gider.
    url = s?.startsWith('https://api.github.com/') ? s : undefined;
  }
  return hepsi;
}
