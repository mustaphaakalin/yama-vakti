import type { BildirimBag, Cvss, Paket, Zararli } from '../../src/tur';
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
async function sayfala(sorgu: string, oku: (l: any) => void, enCok: number) {
  const b: Record<string, string> = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) b.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  let url: string | undefined = `https://api.github.com/advisories?${sorgu}&direction=desc&per_page=100`;
  for (let i = 0; url && i < enCok; i++) {
    const r: Response = await getir(url, b);
    oku(await r.json());
    const s = /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('link') ?? '')?.[1];
    // Belirteç yalnızca GitHub'a gider.
    url = s?.startsWith('https://api.github.com/') ? s : undefined;
  }
}
const den = (t: string) => encodeURIComponent(`>=${t.slice(0, 19)}Z`);
export async function ghsaGetir(sonra: string): Promise<Ghsa[]> {
  const hepsi: Ghsa[] = [];
  await sayfala(`type=reviewed&sort=updated&updated=${den(sonra)}`, (l) => hepsi.push(...ghsaOku(l)), 20);
  return hepsi;
}
/** İçine kötü amaçlı kod konmuş paketler. Yamaları yoktur, CVE almazlar; bu yüzden zafiyet listesine karışmaz. */
export const zararliOku = (l: any): Zararli => {
  if (!Array.isArray(l)) throw new Error('GHSA biçimi değişmiş');
  return l.filter((a) => /^GHSA(-[0-9a-z]{4}){3}$/.test(a.ghsa_id ?? '')).flatMap((a): Zararli => {
    // Aynı paketin her sürümü ayrı satır gelir; tek satırda toplanır.
    const p = new Map<string, [string, string, string[]]>();
    for (const v of a.vulnerabilities ?? []) {
      const k = `${v.package?.ecosystem}|${v.package?.name}`;
      const e = p.get(k) ?? [String(v.package?.ecosystem ?? ''), String(v.package?.name ?? ''), []];
      e[2].push(String(v.vulnerable_version_range ?? ''));
      p.set(k, e);
    }
    return a.withdrawn_at ? [[a.ghsa_id, '', '', '', '']] : [...p.values()].map(([eko, ad, s]) => [a.ghsa_id, eko, ad, s.some((x) => !x || /^>=?\s*0(\.0)*$/.test(x)) ? '' : kes(s.map((x) => x.replace(/^=\s*/, '')).join(', '), 80), iso(a.published_at).slice(0, 10)]);
  });
};
export async function zararliGetir(sonra: string): Promise<Zararli> {
  const hepsi: Zararli = [];
  await sayfala(`type=malware&sort=updated&updated=${den(sonra)}`, (l) => hepsi.push(...zararliOku(l)), 30);
  return hepsi;
}
