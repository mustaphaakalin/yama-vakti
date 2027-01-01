/**
 * Debian ve Ubuntu paket sürümleri. Dağıtımlar yamayı eski sürüme taşır: "9.6p1" üreticiye göre açık,
 * "1:9.6p1-3ubuntu13.5" ise yamalı olabilir. Karşılaştırma dpkg'nin kuralıyla, telefonda veya API'de yapılır.
 * İlke: "yamalı" yalnızca dağıtımın duyurusu varsa ve paketin o dağıtımdan geldiği sürümünden anlaşılıyorsa denir.
 */
import { parcala } from './surum';

/** [düzeltilen paket sürümü, duyuru no, duyuru günü, Ubuntu Pro gerekir mi, kapattığı CVE'ler] */
export type PaketSatir = [string, string, string, 0 | 1, string[]];
/** paket → dağıtım anahtarı ("ubuntu-24.04") → satırlar. Bir CVE yalnızca en yüksek sürümlü satırında durur. */
export type PaketTablo = Record<string, Record<string, PaketSatir[]>>;

/** "Ubuntu 24.04 LTS (Pro)" → ["ubuntu-24.04", 1] */
export function dagitimAnahtar(ad: string): [string, 0 | 1] | null {
  const m = /^(debian|ubuntu)[ -](\d+(?:\.\d+)?)(?: lts)?( \(pro\))?$/i.exec(ad.trim());
  return m ? [`${m[1].toLowerCase()}-${m[2]}`, m[3] ? 1 : 0] : null;
}
/** Kullanıcının yazdığı ad: "Ubuntu 24.04", "debian:12", "debian-12.9" → anahtar. */
export function dagitimOku(s: string): string | null {
  const m = /^(debian|ubuntu)[\s:_-]*(\d{1,2})(\.\d{1,2})?(?:\s*lts)?$/i.exec(s.trim());
  if (!m) return null;
  return m[1].toLowerCase() === 'debian' ? `debian-${m[2]}` : m[3] ? `ubuntu-${m[2]}${m[3]}` : null;
}
export const dagitimAdi = (k: string) => k.replace(/^debian-/, 'Debian ').replace(/^ubuntu-(.*)$/, (_, s: string) => `Ubuntu ${s}${/^\d*[02468]\.04$/.test(s) ? ' LTS' : ''}`);

const BICIM = /^(?:\d+:)?\d[\dA-Za-z.+~]*(?:-[\dA-Za-z.+~]+)*$/;
export const debMi = (v: string) => v.length <= 80 && BICIM.test(v);
/** [dönem, üretici sürümü, dağıtım eki] */
export function debAyir(v: string): [number, string, string] {
  const i = v.indexOf(':');
  const g = i < 0 ? v : v.slice(i + 1);
  const j = g.lastIndexOf('-');
  return [i < 0 ? 0 : Number(v.slice(0, i)), j < 0 ? g : g.slice(0, j), j < 0 ? '' : g.slice(j + 1)];
}
/** dpkg'nin sırası: "~" her şeyden, metnin bitişinden bile küçük; harfler öbür işaretlerden küçük. */
const agirlik = (c: string | undefined) => (c === undefined || /\d/.test(c) ? 0 : c === '~' ? -1 : /[A-Za-z]/.test(c) ? c.charCodeAt(0) : c.charCodeAt(0) + 256);
const rakam = (c: string | undefined) => c !== undefined && c >= '0' && c <= '9';
function parcaKiyas(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    while ((i < a.length && !rakam(a[i])) || (j < b.length && !rakam(b[j]))) {
      const f = agirlik(a[i]) - agirlik(b[j]);
      if (f) return f;
      i++;
      j++;
    }
    while (a[i] === '0') i++;
    while (b[j] === '0') j++;
    let ilk = 0;
    while (rakam(a[i]) && rakam(b[j])) {
      if (!ilk) ilk = a.charCodeAt(i) - b.charCodeAt(j);
      i++;
      j++;
    }
    if (rakam(a[i])) return 1;
    if (rakam(b[j])) return -1;
    if (ilk) return ilk;
  }
  return 0;
}
export function debKiyas(a: string, b: string): number {
  const [e1, u1, r1] = debAyir(a);
  const [e2, u2, r2] = debAyir(b);
  return e1 - e2 || parcaKiyas(u1, u2) || parcaKiyas(r1, r2);
}

/** Dağıtımın kendi deposundan gelmeyen paketlerin izleri. Sürümü büyük görünse de duyuru onları anlatmaz. */
const YABANCI = /pgdg|ppa|sury|bpo|dotdeb|nodesource|fips|\+ubuntu|[~+.-](?:bionic|focal|jammy|noble|resolute|buster|bullseye|bookworm|trixie|forky)/i;
/** Ekin dağıtımdan bağımsız başı: "3ubuntu13.5" → "3", "2+deb12u7" → "2". */
const ekBasi = (r: string) => r.replace(/(?:[~+]?(?:ubuntu|deb\d|esm|build)).*$/, '');
/** Sürümün içinde yazan dağıtım sürümleri. */
const izler = (d: string, v: string) => [...v.matchAll(d === 'debian' ? /deb(\d+)u/g : /[~+.](\d\d\.(?:04|10))(?!\d)/g)].map((m) => m[1]);

/** İmzalı çekirdeğin kaynak paketi ayrı adla görünür, duyurular asıl paketi yazar: linux-signed-aws → linux-aws, Debian'da linux-signed-amd64 → linux. */
export const kaynakAd = (p: string) => p.trim().toLowerCase().replace(/^linux-signed(?:-(?:amd64|arm64|i386)$)?/, 'linux');
export type PaketDurum = 'yamali' | 'guncelle' | 'belirsiz';
/**
 * Yanlış paketin sürümü mü: "linux" adına yazılmış linux-aws (ABI 1000 ve üstü) ya da hwe çekirdeği, "php8.1" adına yazılmış 8.3.
 * Sürümü büyük göründüğü için yoksa "yamalı" çıkardı.
 */
function baskaPaket(paket: string, [u1, r1]: [string, string], [u2, r2]: [string, string]): boolean {
  const basla = (u: string, e: string) => u.startsWith(e) && !/^\d/.test(u.slice(e.length));
  const ek = /\d+(?:\.\d+)*$/.exec(paket)?.[0];
  if (ek && basla(u2, ek) && !basla(u1, ek)) return true;
  if (!/^linux(-|$)/.test(paket)) return false;
  const dal = (u: string) => u.split('.').slice(0, 2).join('.');
  return dal(u1) !== dal(u2) || parseInt(r1, 10) >= 1000 !== parseInt(r2, 10) >= 1000;
}
export function paketBak(kurulu: string, duzeltilen: string, dagitim: string, paket: string): PaketDurum {
  // Debian'ın imzalı çekirdeğinde 6.1.176-1, "6.1.176+1" diye görünür.
  const v = kurulu.trim().replace(/\+b\d+$/, '').replace(/\+(?=\d+$)/, /^linux-signed/i.test(paket.trim()) && dagitim.startsWith('debian') ? '-' : '+');
  if (!debMi(v) || !debMi(duzeltilen)) return 'belirsiz';
  const k = debKiyas(v, duzeltilen);
  if (k === 0) return 'yamali';
  if (YABANCI.test(v)) return 'belirsiz';
  const [ad, no] = dagitim.split('-');
  const [e1, u1, r1] = debAyir(v);
  const [e2, u2, r2] = debAyir(duzeltilen);
  const iz = izler(ad, r1 || u1);
  // Başka sürümün paketi; dönemi ya da eki eksik yazılmış sürüm de kesin konuşmaya yetmez.
  if ((iz.length && !iz.includes(no)) || e1 !== e2 || (r2 && !r1) || baskaPaket(kaynakAd(paket), [u1, r1], [u2, r2])) return 'belirsiz';
  if (k < 0) return 'guncelle';
  if (iz.includes(no)) return 'yamali';
  // Yalnız dağıtımda yapılan paketlerde (dpkg, snapd) üretici sürümü ayrı yazmaz.
  if (!r1 && !r2 && /ubuntu|deb\d/.test(u1) && ekBasi(u1) === ekBasi(u2)) return 'yamali';
  const sayi = /^\d+(\.\d+)*$/;
  if (u1 === u2 && (ekBasi(r1) === ekBasi(r2) || (sayi.test(r1) && sayi.test(r2)))) return 'yamali';
  // Debian çekirdeği gibi dal içinde yeni sürüme geçen, işaretsiz paketler: 6.1.176-1 → 6.1.180-1
  const dal = (u: string) => /^(\d+\.\d+)\.\d+$/.exec(u)?.[1];
  return ad === 'debian' && sayi.test(r1) && sayi.test(r2) && !!dal(u1) && dal(u1) === dal(u2) ? 'yamali' : 'belirsiz';
}

/** Paket sürümünden üreticinin sürümü: "2:4.17.12+dfsg-0+deb12u5" → "4.17.12". Okunamıyorsa null. */
export function ureticiSurumu(v: string): string | null {
  if (!debMi(v)) return null;
  const u = debAyir(v)[1].replace(/[+~.-]?(?:dfsg|ds|repack|git|really|esr).*$/i, '');
  return parcala(u) ? u : null;
}
const TAKMA: Record<string, string[]> = { apache2: ['apache http server', 'http server'], bind9: ['bind', 'bind 9'], 'mysql-8.0': ['mysql server', 'mysql'], tiff: ['libtiff'], exim4: ['exim'], squid3: ['squid'], glibc: ['gnu c library'] };
/** Paketin CVE kayıtlarında geçebileceği adlar: postgresql-16 → postgresql, php8.3 → php, linux-aws → linux. */
export function paketAdlari(p: string): string[] {
  const a = kaynakAd(p);
  const kok = a.startsWith('linux-') ? 'linux' : a.replace(/-?\d+(\.\d+)*$/, '');
  return [...new Set([a, ...(kok.length > 1 ? [kok] : []), ...(TAKMA[a] ?? []), ...(TAKMA[kok] ?? [])])];
}

/** Duyurulardan tablo. Aynı açık ikinci kez düzeltildiyse (eksik kalan yama) yüksek sürüm esas alınır. */
export function paketTablosu(l: { no: string; t: string; c: string[]; f: [string, string, string, string[]?][] }[]): PaketTablo {
  const m = new Map<string, Map<string, { s: string; no: string; t: string; pro: 0 | 1 }>>();
  const enUst = new Map<string, { s: string; no: string; t: string; pro: 0 | 1 }>();
  for (const a of l) for (const [d, p, s, yalniz] of a.f) {
    const k = dagitimAnahtar(d);
    if (!k || !debMi(s)) continue;
    const y = { s, no: a.no, t: a.t, pro: k[1] };
    const yer = `${p}|${k[0]}`;
    const buyuk = (e?: typeof y) => !e || (debKiyas(s, e.s) || e.pro - y.pro) > 0;
    if (buyuk(enUst.get(yer))) enUst.set(yer, y);
    const c = m.get(yer) ?? m.set(yer, new Map()).get(yer)!;
    for (const id of yalniz ?? a.c) if (buyuk(c.get(id))) c.set(id, y);
  }
  const o: PaketTablo = Object.create(null);
  for (const [yer, c] of m) {
    const [p, d] = yer.split('|');
    const r = new Map<string, PaketSatir>();
    const ekle = (y: { s: string; no: string; t: string; pro: 0 | 1 }, id?: string) => {
      const x = r.get(`${y.s}|${y.no}`) ?? r.set(`${y.s}|${y.no}`, [y.s, y.no, y.t, y.pro, []]).get(`${y.s}|${y.no}`)!;
      if (id) x[4].push(id);
    };
    ekle(enUst.get(yer)!);
    for (const [id, y] of c) ekle(y, id);
    // En yüksek sürüm başta durur: "en yeni güvenlik güncellemesi" odur.
    (o[p] ??= {})[d] = [...r.values()].sort((a, b) => debKiyas(b[0], a[0]) || a[3] - b[3]);
  }
  return o;
}
/** Uygulamaya giden küçük tablo: listedeki CVE'ler ve her paketin en yeni güncellemesi. */
export function paketOzeti(t: PaketTablo, var_: Set<string>): PaketTablo {
  return Object.fromEntries(Object.entries(t).map(([p, x]) => [p, Object.fromEntries(Object.entries(x).map(([d, l]) => [d, l.map((s, i): [PaketSatir, number] => [[s[0], s[1], s[2], s[3], s[4].filter((c) => var_.has(c))], i]).filter(([s, i]) => !i || s[4].length).map(([s]) => s)]))]));
}
export const paketSatirlari = (t: PaketTablo | null | undefined, paket: string, dagitim: string): PaketSatir[] | undefined => {
  const p = kaynakAd(paket);
  return t && Object.hasOwn(t, p) && Object.hasOwn(t[p], dagitim) ? t[p][dagitim] : undefined;
};
export const dagitimlar = (t: PaketTablo) => [...new Set(Object.values(t).flatMap((x) => Object.keys(x)))].sort((a, b) => a.split('-')[0].localeCompare(b.split('-')[0]) || Number(b.split('-')[1]) - Number(a.split('-')[1]));
