import type { DagitimYama } from '../../src/tur';
import { getir, json, sirayla } from '../ag';

/**
 * Debian (DSA, DLA) ve Ubuntu (USN) güvenlik güncellemeleri: açık hangi dağıtım sürümünde, hangi pakette kapandı.
 * İkisi de OSV.dev'in açık deposundan, aynı biçimde gelir. Debian CC BY 4.0, Ubuntu CC BY-SA 4.0 lisanslıdır:
 * Ubuntu'dan gelen alanlar bizde de CC BY-SA 4.0 ile sunulur (web/terms.html, API'de "license").
 */
export type Dagitim = 'debian' | 'ubuntu';
/** f: [dağıtım sürümü, paket, düzeltilen sürüm, yalnızca şu CVE'ler (hepsi değilse)] */
export type Duyuru = { no: string; t: string; c: string[]; f: [string, string, string, string[]?][] };
const DEPO = 'https://storage.googleapis.com/osv-vulnerabilities';
const ORTAM: Record<Dagitim, string> = { debian: 'Debian', ubuntu: 'Ubuntu' };
/** Her türden en yeni kaç duyuru saklanır; yaklaşık son üç ay veya fazlası (Ubuntu ayda 600 kadar duyuru yayımlıyor). Artırılırsa SAKLAMA_BICIMI de artmalı ki eskiler bir kez okunsun. */
const SAKLA: Record<string, number> = { DSA: 400, DLA: 400, USN: 2500 };
export const SAKLAMA_BICIMI = 2;
const TUR: Record<Dagitim, RegExp> = { debian: /^(DSA|DLA)-(\d+)-\d+$/, ubuntu: /^(USN)-(\d+)-\d+$/ };

/** "Debian:12", "Ubuntu:24.04:LTS", "Ubuntu:Pro:18.04:LTS". FIPS ve gerçek zamanlı çekirdek gibi özel dallar atlanır. */
export function surumAdi(eko: string): string | null {
  const m = /^(Debian|Ubuntu)(:Pro)?:(\d+(?:\.\d+)?)(:LTS)?$/.exec(eko);
  return m ? `${m[1]} ${m[3]}${m[4] ? ' LTS' : ''}${m[2] ? ' (Pro)' : ''}` : null;
}
const cveler = (l: unknown[]) => [...new Set(l.flatMap((x) => /^(?:DEBIAN-|UBUNTU-)?(CVE-\d{4}-\d{4,})$/.exec(String(x))?.[1] ?? []))].sort();

/** Geri çekilmiş veya CVE'si olmayan duyuru null döner. */
export function duyuruOku(d: any): Duyuru | null {
  if (typeof d?.id !== 'string' || !Array.isArray(d.affected)) throw new Error('OSV biçimi değişmiş');
  const c = cveler([...(d.upstream ?? []), ...(d.aliases ?? []), ...(d.related ?? [])]);
  if (d.withdrawn || !c.length) return null;
  const f: Duyuru['f'] = [];
  for (const a of d.affected) {
    const s = surumAdi(String(a?.package?.ecosystem));
    const ad = String(a?.package?.name ?? '');
    const v = (a?.ranges ?? []).flatMap((r: any) => r.events ?? []).map((e: any) => e.fixed).filter(Boolean).at(-1);
    // Sürüm "0" Debian'da "hiç etkilenmedi" demektir.
    if (!s || !ad || !v || v === '0') continue;
    const o = a.database_specific?.cves_map?.cves;
    const y = Array.isArray(o) ? cveler(o.map((x: any) => x?.id)) : c;
    f.push(y.length && y.join() !== c.join() ? [s, ad, String(v), y] : [s, ad, String(v)]);
  }
  return { no: d.id, t: String(d.published ?? d.modified).slice(0, 10), c, f };
}

/** Değişiklik listesi en yeniden eskiye sıralıdır; imlece gelince okuma kesilir. */
async function degisenler(eko: string, sonra: string | null): Promise<[string, string][]> {
  const r = await getir(`${DEPO}/${eko}/modified_id.csv`);
  const o: [string, string][] = [];
  let kalan = '';
  const coz = new TextDecoder();
  for await (const p of r.body as unknown as AsyncIterable<Uint8Array>) {
    const l = (kalan + coz.decode(p, { stream: true })).split('\n');
    kalan = l.pop()!;
    for (const s of l) {
      const [t, id] = s.trim().split(',');
      if (!id) continue;
      if (sonra && t <= sonra) return o;
      o.push([t, id.split('/').at(-1)!]);
    }
  }
  if (!sonra && !o.length) throw new Error(`OSV ${eko} listesi boş`);
  return o;
}
/** Numarası en büyük olanlar en yenilerdir; her türden sınır kadarı kalır. */
export function enYeniler(l: string[], tur: RegExp): Set<string> {
  const g = new Map<string, [number, string][]>();
  for (const x of l) { const m = tur.exec(x); if (m) g.set(m[1], [...(g.get(m[1]) ?? []), [Number(m[2]), x]]); }
  return new Set([...g].flatMap(([t, y]) => y.sort((a, b) => b[0] - a[0]).slice(0, SAKLA[t]).map((z) => z[1])));
}
export async function dagitimGetir(ad: Dagitim, eski: Duyuru[], imlec: string | null): Promise<{ l: Duyuru[]; imlec: string; yeni: number }> {
  const eko = ORTAM[ad];
  const d = await degisenler(eko, imlec);
  const tut = enYeniler([...new Set([...eski.map((x) => x.no), ...d.map((x) => x[1])])], TUR[ad]);
  const iste = [...new Set(d.map((x) => x[1]))].filter((x) => tut.has(x));
  const { sonuc, hata } = await sirayla(iste, 12, async (id) => ({ id, y: duyuruOku(await json(`${DEPO}/${eko}/${id}.json`)) }));
  if (hata > iste.length * 0.05 + 2) throw new Error(`${hata}/${iste.length} duyuru indirilemedi`);
  const m = new Map(eski.filter((x) => tut.has(x.no)).map((x) => [x.no, x]));
  for (const { id, y } of sonuc) y ? m.set(id, y) : m.delete(id);
  return { l: [...m.values()].sort((a, b) => b.t.localeCompare(a.t) || b.no.localeCompare(a.no, 'en', { numeric: true })), imlec: d[0]?.[0] ?? imlec!, yeni: iste.length };
}

const EN_COK_PAKET = 2;
const EN_COK_SATIR = 10;
/** CVE → gösterilecek satırlar. Aynı paketi yeniden düzelten duyuru varsa en yenisi geçerlidir. */
export function yamaTablosu(duyurular: Duyuru[]): Map<string, { y: DagitimYama; t: string }[]> {
  const o = new Map<string, Map<string, { y: DagitimYama; t: string }>>();
  for (const a of [...duyurular].sort((x, y) => x.t.localeCompare(y.t) || x.no.localeCompare(y.no, 'en', { numeric: true })))
    for (const [d, p, s, yalniz] of a.f) for (const c of yalniz ?? a.c) {
      if (!o.has(c)) o.set(c, new Map());
      o.get(c)!.set(`${d}|${p}`, { y: { d, p, s, no: a.no }, t: a.t });
    }
  // Debian önce, sonra Ubuntu, en sonda Pro; içinde yeni sürüm üstte. Çok paketli güncellemede kısa adlı (asıl) paketler kalır: linux, linux-aws'den önce.
  const sira = (d: string) => (d.startsWith('Debian') ? 0 : d.endsWith('(Pro)') ? 2 : 1);
  const no = (d: string) => Number(/[\d.]+/.exec(d)?.[0] ?? 0);
  return new Map([...o].map(([c, m]) => {
    const say = new Map<string, number>();
    const l = [...m.values()]
      .sort((a, b) => sira(a.y.d) - sira(b.y.d) || no(b.y.d) - no(a.y.d) || a.y.p.length - b.y.p.length || a.y.p.localeCompare(b.y.p))
      .filter((x) => { const n = (say.get(x.y.d) ?? 0) + 1; say.set(x.y.d, n); return n <= EN_COK_PAKET; });
    return [c, l.slice(0, EN_COK_SATIR)];
  }));
}
