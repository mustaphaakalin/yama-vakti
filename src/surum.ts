/**
 * Sürüm karşılaştırması. Yapay zekâ yoktur: CVE kaydındaki aralıklar telefonda karşılaştırılır.
 * İlke: emin olunamayan her durumda "belirsiz" denir. "Etkilenmiyor" yalnızca bütün aralıklar okunabildiyse çıkar.
 */
/** [1 etkilenen / 0 etkilenmeyen, başlangıç, üst sınır (hariç), üst sınır (dahil)]; boş metin sınır yok demektir. */
export type Aralik = [0 | 1, string, string, string];
/** varsayilan: listede olmayan sürümler için kaydın dediği. eksik: okunamayan veya sığmayan aralık var. */
export type UrunAralik = { s: string; u: string; v: 'e' | 'h' | '?'; a: Aralik[]; eksik?: 1 };
export type Surumler = Record<string, UrunAralik[]>;
export type Sonuc = { durum: 'etkileniyor' | 'etkilenmiyor' | 'belirsiz'; duzeltilen?: string; /** Dağıtım paketinde: kapatan duyuru ve Ubuntu Pro gerekip gerekmediği. */ duyuru?: string; pro?: boolean };

const ON = /^(alpha|beta|rc|pre|preview|dev|snapshot|canary|nightly)$/;
const temiz = (s: string) => s.trim().toLowerCase().replace(/^(v|version|ver)\.?\s*(?=\d)/, '');
/** "7.4.3", "v1.2-rc1", "8.0 U3n", "10.0.19045.1" okunur; "tüm sürümler" gibi sözler okunmaz (null). */
export function parcala(s: string): readonly (number | string)[] | null {
  const e = okunan.get(s);
  if (e !== undefined) return e;
  // Aynı sınırlar yüzlerce kayıtta geçer; API'de istek başına işlemci süresi kısıtlıdır.
  if (okunan.size > 20000) okunan.clear();
  const r = coz(s);
  okunan.set(s, r);
  return r;
}
const okunan = new Map<string, readonly (number | string)[] | null>();
function coz(s: string): (number | string)[] | null {
  const t = temiz(s).replace(/\+.*$/, '');
  if (!/^\d[\da-z._ \-]*$/.test(t) || t.length > 40) return null;
  // "1.0b2" beta, "1.1.1b" ise OpenSSL'deki gibi sonraki yamadır: harfin ardından sayı gelmesine bakılır.
  const p = (t.match(/\d+|[a-z]+/g) ?? []).map((x, i, l) => (/\d/.test(x) ? Number(x) : l[i + 1] && /\d/.test(l[i + 1]) ? ({ a: 'alpha', b: 'beta' }[x] ?? x) : x));
  // Çok uzun kelime (ör. "7 before") sürüm değil, cümledir.
  return p.some((x) => typeof x === 'string' && x.length > 8) || p.some((x) => typeof x === 'string' && /^(before|and|to|or|all|prior|through|up|x)$/.test(x)) ? null : p;
}
/** Eksik sayı sıfırdır (1.2 = 1.2.0); ön sürüm eki küçük (1.2-rc1 < 1.2), öbür ekler büyüktür (8.0 U3 > 8.0). */
const d = (z: number | string | undefined) => (typeof z === 'number' ? 1 : z === undefined ? 0 : ON.test(z) ? -1 : 0.5);
export function kiyas(a: readonly (number | string)[], b: readonly (number | string)[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    if (typeof x === 'string' && typeof y === 'string') return d(x) !== d(y) ? d(x) - d(y) : x < y ? -1 : 1;
    if (x === undefined && y === 0) continue;
    if (y === undefined && x === 0) continue;
    return d(x) - d(y);
  }
  return 0;
}
const bosMu = (s: unknown) => !s || /^(n\/a|unknown|unspecified|0|-)$/i.test(String(s).trim());

/** GitHub ve bazı CNA'lar aralığı tek metin yazar: ">= 1.0, < 1.2.3" */
export function metinAralik(s: string): [string, string, string] | null {
  let r: [string, string, string] = ['', '', ''];
  for (const p of s.split(/,|&&/).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(<=|>=|<|>|=|≤|≥)\s*(\S+)$/.exec(p);
    if (!m || !parcala(m[2])) return null;
    // ">" için küçük bir fazlalık: sınırın kendisi de etkilenen sayılır, temkinli taraf budur.
    if (m[1].startsWith('>') || m[1] === '≥') r[0] = m[2];
    else if (m[1] === '<') r[1] = m[2];
    else if (m[1] === '=') r = [m[2], '', m[2]];
    else r[2] = m[2];
  }
  return r.some(Boolean) ? r : null;
}
const EN_COK = 40;
/** CVE kaydının "affected" girdisinden. */
export function araliklar(a: any): UrunAralik {
  const o: UrunAralik = { s: bosMu(a.vendor) ? '' : String(a.vendor).slice(0, 80), u: String((bosMu(a.product) ? a.packageName : a.product) ?? '').slice(0, 100), v: a.defaultStatus === 'affected' ? 'e' : a.defaultStatus === 'unaffected' ? 'h' : '?', a: [] };
  const v = a.versions ?? [];
  for (const x of v) {
    // Commit özetleri sürümle karşılaştırılamaz; aynı kayıtta numaralı sürümler ayrıca yazar.
    if (x.versionType === 'git') continue;
    if (x.status !== 'affected' && x.status !== 'unaffected') { o.eksik = 1; continue; }
    const d = x.status === 'affected' ? 1 : 0;
    const ham = String(x.version ?? '').trim();
    const ust = x.lessThan ?? '';
    const ustD = x.lessThanOrEqual ?? '';
    const tek = !ust && !ustD;
    if (tek && ham === '*') { o.a.push([d, '', '', '*']); continue; }
    const m = /[<>≤≥=]/.test(ham) ? metinAralik(ham) : null;
    if (m) { o.a.push([d, ...m]); continue; }
    const bas = bosMu(ham) || ham === '*' ? '' : ham.replace(/(\.[x*])+$/i, '');
    if (tek && !bas) { o.eksik = 1; continue; }
    const g: Aralik = tek ? (bas !== ham ? [d, '', '', `${bas}.*`] : [d, bas, '', bas]) : [d, bas, String(ust), String(ustD)];
    const oku = (s: string) => !s || s === '*' || !!parcala(s.replace(/\.\*$/, ''));
    if (!g.slice(1).every((s) => oku(String(s))) || Object.keys(x.changes ?? {}).length) o.eksik = 1;
    if (!g.slice(1).every((s) => oku(String(s)))) continue;
    const sinir = g[2] || g[3];
    if (!tek && bas && sinir && !sinir.includes('*')) {
      const f = kiyas(parcala(bas)!, parcala(sinir)!);
      // Chrome ve Tanium "X sürümü, X'ten küçük" yazar; kastedilen X'ten önceki bütün sürümlerdir.
      if (f === 0 && g[2]) g[1] = '';
      // Başlangıcı bitişinden büyük aralık yazım hatasıdır: başlangıç etkilenen sayılır, gerisi belirsiz kalır.
      else if (f > 0) { o.eksik = 1; o.a.push([d, bas, '', bas]); continue; }
    }
    o.a.push(g);
  }
  if (o.a.length > EN_COK) { o.a.length = EN_COK; o.eksik = 1; }
  if (!v.length || (!o.a.length && v.some((x: any) => x.versionType === 'git'))) o.eksik = 1;
  return o;
}
const onek = (v: readonly (number | string)[], s: string) => {
  const p = parcala(s.replace(/\.\*$/, ''));
  return !!p && p.every((x, i) => (v[i] ?? 0) === x);
};
function icinde(v: readonly (number | string)[], [, bas, ust, ustD]: Aralik): boolean {
  if (bas && kiyas(v, parcala(bas)!) < 0) return false;
  if (ust && ust !== '*') return ust.endsWith('.*') ? kiyas(v, parcala(ust.slice(0, -2))!) < 0 : kiyas(v, parcala(ust)!) < 0;
  if (ustD && ustD !== '*') return ustD.endsWith('.*') ? onek(v, ustD) || (!!bas && kiyas(v, parcala(ustD.slice(0, -2))!) < 0) : kiyas(v, parcala(ustD)!) <= 0;
  return true;
}
export const yaz = (s: string) => s.toLocaleLowerCase('en').replace(/ı/g, 'i').replace(/[\s_\-]+/g, ' ').trim();
/** Ürün adı birebir aranır: "react" yazan kişiye "React Router" açığı için etkileniyorsun denmez. */
export function urunMu(ad: string, x: UrunAralik): boolean {
  const a = yaz(ad);
  return a.length > 1 && urunAdlari(x).includes(a);
}
/** Bir ürünün sorulabileceği adlar: "FortiOS", "Fortinet FortiOS". API dizini de bu adlarla kurulur. */
export function urunAdlari(x: Pick<UrunAralik, 's' | 'u'>): string[] {
  const s = yaz(x.s);
  const u = yaz(x.u);
  const kisa = s && u.startsWith(`${s} `) ? u.slice(s.length + 1) : u;
  return [...new Set([u, kisa, `${s} ${u}`.trim(), ...u.split(/ ?[,/] ?/).flatMap((p) => [p, `${s} ${p}`.trim()])])];
}
function tekUrun(v: readonly (number | string)[], x: UrunAralik): Sonuc {
  const e = x.a.filter((r) => r[0] === 1);
  const uyan = e.filter((r) => icinde(v, r));
  // Üst sınır "*" değilse, etkilenmeyen ilk sürümdür.
  const sinir = e.map((r) => r[2]).filter((s) => s && !s.includes('*'));
  const enKucuk = (l: string[]) => l.reduce<string | undefined>((m, s) => (kiyas(parcala(s)!, v) > 0 && (!m || kiyas(parcala(s)!, parcala(m)!) < 0) ? s : m), undefined);
  const sonuc = (): Sonuc => {
    const duzeltilen = enKucuk(sinir) ?? enKucuk(x.a.filter((r) => r[0] === 0 && r[1]).map((r) => r[1]));
    return { durum: 'etkileniyor', ...(duzeltilen ? { duzeltilen } : {}) };
  };
  if (x.a.some((r) => r[0] === 0 && icinde(v, r))) return { durum: uyan.length ? 'belirsiz' : 'etkilenmiyor' };
  if (uyan.length) {
    // Bazı kayıtlar her dalı "0'dan" başlatır (< 26.0.8 ve < 25.0.15). Kendi dalının düzeltmesini almış sürüm için kesin konuşulmaz.
    const dal = sinir.some((s) => { const p = parcala(s)!; return p.length > 1 && kiyas(v, p) >= 0 && p.slice(0, -1).every((y, i) => (v[i] ?? 0) === y); });
    return dal ? { durum: 'belirsiz' } : sonuc();
  }
  if (x.eksik) return { durum: 'belirsiz' };
  if (x.v === 'e') return sonuc();
  if (x.v === 'h') return { durum: 'etkilenmiyor' };
  // Kayıt aralık dışını tanımlamıyorsa yalnızca bütün üst sınırları geçmiş sürüm temiz sayılır.
  const gecti = e.length > 0 && e.every((r) => (r[2] || r[3]) && !`${r[2]}${r[3]}`.includes('*') && !(r[1] && r[1] === r[3]) && kiyas(v, parcala(r[2] || r[3])!) >= 0);
  return { durum: gecti ? 'etkilenmiyor' : 'belirsiz' };
}
export function surumBak(ad: string, surum: string, l: UrunAralik[] | undefined): Sonuc {
  return surumSonuc(surum, (l ?? []).filter((x) => urunMu(ad, x)));
}
/** Ürünü önceden eşlenmiş girdiler için. */
export function surumSonuc(surum: string, u: UrunAralik[]): Sonuc {
  const v = parcala(surum);
  if (!v || !u.length) return { durum: 'belirsiz' };
  const s = u.map((x) => tekUrun(v, x));
  return s.find((x) => x.durum === 'etkileniyor') ?? s.find((x) => x.durum === 'belirsiz') ?? s[0];
}
