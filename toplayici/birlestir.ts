import { enYuksek, oncelikBul } from '../src/oncelik';
import { rolBul } from '../src/rol';
import { metinAralik, type Surumler, type UrunAralik } from '../src/surum';
import type { Akis, Bildirim, BildirimBag, Dizin, Kayit, KaynakDurumu, KaynakId, Ozet } from '../src/tur';
import type { Euvd } from './kaynaklar/euvd';
import type { Epss } from './kaynaklar/epss';
import type { Ghsa } from './kaynaklar/ghsa';
import type { Kev } from './kaynaklar/kev';
import { yamaTablosu, type Duyuru } from './kaynaklar/dagitim';
import type { Rhsa } from './kaynaklar/rhsa';
import { type Nvd, nvdUygula } from './kaynaklar/nvd';

export type Havuz = Map<string, Kayit>;
const SIRA: KaynakId[] = ['kev', 'sgb', 'euvd', 'ics', 'ghsa', 'cve', 'rhsa', 'debian', 'ubuntu', 'nvd', 'epss'];
const kaynakEkle = (k: Kayit, s: KaynakId) => {
  if (!k.kaynaklar.includes(s)) k.kaynaklar = SIRA.filter((x) => x === s || k.kaynaklar.includes(x));
};
export const bosKayit = (id: string, baslik: string, aciklama: string, yayin: string): Kayit => ({
  id, baslik, aciklama, yayin, guncel: yayin, urunler: [], paketler: [], cvss: [], cwe: [], bildirimler: [], baglantilar: [], kaynaklar: [], roller: [], oncelik: 'izle', nedenler: [],
});

/** CVE kaydı yenilenince öbür kaynaklardan gelenler korunur. Aynı CVE hiçbir zaman iki kayıt olmaz. */
export function cveEkle(h: Havuz, y: Kayit) {
  const e = h.get(y.id);
  if (!e) return void h.set(y.id, y);
  const disPuan = e.cvss.filter((c) => c.kaynak === 'NVD' || c.kaynak === 'GitHub');
  h.set(y.id, {
    ...y,
    cvss: [...y.cvss, ...disPuan],
    cwe: [...new Set([...y.cwe, ...e.cwe])],
    kev: e.kev, epss: e.epss, euvd: e.euvd, nvd: e.nvd,
    bildirimler: e.bildirimler, paketler: e.paketler,
    kaynaklar: SIRA.filter((s) => s === 'cve' || e.kaynaklar.includes(s)),
  });
}
const bagla = (k: Kayit, b: BildirimBag) => {
  k.bildirimler = [...k.bildirimler.filter((x) => x.no !== b.no), b];
  kaynakEkle(k, b.kaynak);
};
export function kevUygula(h: Havuz, l: Kev[], sonra: string) {
  const kevde = new Map(l.map((x) => [x.id, x]));
  // CISA bir kaydı katalogdan çıkarırsa bizde de çıkar.
  for (const k of h.values()) if (k.kev && !kevde.has(k.id)) { delete k.kev; k.kaynaklar = k.kaynaklar.filter((s) => s !== 'kev'); }
  for (const x of l) {
    if (x.kev.eklendi < sonra && !h.has(x.id)) continue;
    const k = h.get(x.id) ?? bosKayit(x.id, x.kev.ad, x.aciklama, `${x.kev.eklendi}T00:00:00.000Z`);
    h.set(x.id, k);
    k.kev = x.kev;
    if (!k.urunler.length) k.urunler = [{ satici: x.satici, urun: x.urun, etkilenen: [], duzeltilen: [] }];
    kaynakEkle(k, 'kev');
  }
}
/** "Logo Yazılım - Logo Pera Güvenlik Bildirimi" -> satıcı ve ürün. Ayrılamıyorsa başlığın kendisi ürün olur. */
export function basliktanUrun(b: Pick<Bildirim, 'kaynak' | 'baslik'>) {
  const ad = b.kaynak === 'sgb' ? b.baslik.replace(/[\u200b\s]*(çoklu ürün )?güvenlik (bildirimi|zafiyeti|zafiyetleri|açığı|açıkları)\s*$/i, '').trim() || b.baslik : b.baslik;
  const m = b.kaynak === 'sgb' ? /^(.{2,60}?)\s+[-–]\s+(.{2,})$/.exec(ad) : null;
  return { satici: m?.[1] ?? '', urun: m?.[2] ?? ad, etkilenen: [], duzeltilen: [] };
}
/** Kurum bir açığı CVE kaydı yayımlanmadan duyurabilir. Kaydı olmadığı doğrulanan (kayitsiz) CVE listeye bildirimin başlığıyla girer; kayıt gelince cveEkle yerine geçer. */
export const bildirimUygula = (h: Havuz, l: Bildirim[], kayitsiz: Set<string> = new Set()) => {
  for (const b of l) for (const id of b.cve) {
    if (!h.has(id) && kayitsiz.has(id) && b.baslik) h.set(id, { ...bosKayit(id, b.baslik, '', `${b.tarih}T00:00:00.000Z`), urunler: [basliktanUrun(b)] });
    const k = h.get(id);
    if (k) bagla(k, { kaynak: b.kaynak, no: b.no, baslik: b.baslik, url: b.url, tarih: b.tarih });
  }
};
export function ghsaUygula(h: Havuz, l: Ghsa[], sonra: string) {
  for (const a of l) {
    const id = a.cve ?? a.bag.no;
    if (!h.has(id) && a.bag.tarih < sonra) continue;
    // CVE'si sonradan verilen bildirim eski GHSA kaydını kapatır.
    if (a.cve) h.delete(a.bag.no);
    const k = h.get(id) ?? bosKayit(id, a.bag.baslik, a.aciklama, a.bag.tarih);
    h.set(id, k);
    k.paketler = [...k.paketler.filter((p) => !a.paketler.some((q) => q.eko === p.eko && q.ad === p.ad)), ...a.paketler];
    k.cvss = [...k.cvss.filter((c) => c.kaynak !== 'GitHub'), ...a.cvss];
    k.cwe = [...new Set([...k.cwe, ...a.cwe])];
    bagla(k, a.bag);
  }
}
/** Bir CVE onlarca RHSA'da geçebilir; en yeni altısı yeter, gerisi Red Hat'in CVE sayfasındadır. */
export const rhsaUygula = (h: Havuz, l: Rhsa[]) => {
  let n = 0;
  for (const a of l) for (const id of a.cve) {
    const k = h.get(id);
    if (!k) continue;
    bagla(k, a.bag);
    const r = k.bildirimler.filter((b) => b.kaynak === 'rhsa').sort((x, y) => y.tarih.localeCompare(x.tarih)).slice(0, 6);
    k.bildirimler = [...k.bildirimler.filter((b) => b.kaynak !== 'rhsa'), ...r];
    n++;
  }
  return n;
};
export const duyuruAdres = (no: string) => (no.startsWith('USN') ? `https://ubuntu.com/security/notices/${no}` : `https://security-tracker.debian.org/tracker/${no}`);
/** Debian ve Ubuntu satırları her çalışmada saklanan duyurulardan baştan kurulur; duyurusu geri çekilenin satırı da gider. */
export const dagitimUygula = (h: Havuz, l: Duyuru[]) => {
  const m = yamaTablosu(l);
  let n = 0;
  for (const k of h.values()) {
    delete k.dagitim;
    k.bildirimler = k.bildirimler.filter((b) => b.kaynak !== 'debian' && b.kaynak !== 'ubuntu');
    k.kaynaklar = k.kaynaklar.filter((s) => s !== 'debian' && s !== 'ubuntu');
    const y = m.get(k.id);
    if (!y?.length) continue;
    k.dagitim = y.map((x) => x.y);
    for (const { y: { d, p, no }, t } of y) if (!k.bildirimler.some((b) => b.no === no)) bagla(k, { kaynak: no.startsWith('USN') ? 'ubuntu' : 'debian', no, baslik: `${d.split(' ')[0]}: ${p}`, url: duyuruAdres(no), tarih: t });
    n++;
  }
  return n;
};
export const euvdUygula = (h: Havuz, l: Euvd[]) => {
  for (const x of l) { const k = h.get(x.cve); if (k) { k.euvd = { id: x.id, istismar: x.istismar }; kaynakEkle(k, 'euvd'); } }
};
export const nvdHepsi = (h: Havuz, l: Nvd[]) => {
  let n = 0;
  for (const x of l) { const k = h.get(x.id); if (k) { nvdUygula(k, x); kaynakEkle(k, 'nvd'); n++; } }
  return n;
};
export const epssUygula = (h: Havuz, e: Epss) => {
  let n = 0;
  for (const k of h.values()) { const p = e.puan.get(k.id); if (p) { k.epss = { olasilik: p[0], yuzdelik: p[1], tarih: e.tarih }; kaynakEkle(k, 'epss'); n++; } }
  return n;
};

/**
 * Listede kaydın yeri: yayımlandığı gün ya da CISA kataloğuna girdiği gün, hangisi yeniyse.
 * SGB'nin sonradan duyurduğu eski CVE (7 günden fazla) duyurulduğu güne girer; yoksa Telegram'a gidip listede hiç görünmezdi.
 */
export const olayTarihi = (k: Kayit) => {
  const g = k.kev && `${k.kev.eklendi}T23:59` > k.yayin ? k.kev.eklendi : k.yayin.slice(0, 10);
  const s = k.bildirimler.reduce((a, b) => (b.kaynak === 'sgb' && b.tarih > a ? b.tarih : a), '');
  return s && Date.parse(s) - Date.parse(g) > 7 * 864e5 ? s : g;
};
export function urunAdi(k: Kayit): string {
  const u = k.urunler[0];
  if (!u) return k.paketler[0]?.ad ?? k.id;
  const s = u.satici.replace(/,? (inc|llc|ltd|corp|corporation|gmbh|foundation|software foundation|project)\.?$/i, '');
  const ad = !u.urun ? s : !s || u.urun.toLowerCase().startsWith(s.toLowerCase()) || s.toLowerCase().startsWith(u.urun.toLowerCase()) ? u.urun : `${s} ${u.urun}`;
  return ad.length > 70 ? `${ad.slice(0, 69)}…` : ad;
}
export function hesapla(h: Havuz) {
  for (const k of h.values()) {
    // CVE'nin kendi başlığı yoksa açıklamanın ilk cümlesi yerine CISA'nın verdiği ad kullanılır.
    if (k.kev?.ad && k.aciklama.startsWith(k.baslik.replace(/…$/, ''))) k.baslik = k.kev.ad;
    Object.assign(k, oncelikBul(k));
    k.roller = rolBul(k);
  }
}
/** Penceredeki bütün kayıtların sürüm aralıkları; GitHub paketleri de aynı biçime çevrilir. */
export function surumTablosu(h: Havuz, idler: string[]): Surumler {
  const o: Surumler = {};
  for (const id of idler) {
    const k = h.get(id)!;
    const l = [
      ...(k.araliklar ?? []),
      ...k.paketler.map((p): UrunAralik => {
        const m = metinAralik(p.aralik);
        return { s: '', u: p.ad, v: '?', a: m ? [[1, ...m]] : [], ...(m ? {} : { eksik: 1 as const }) };
      }),
    ].filter((x) => x.a.length);
    if (l.length) o[id] = l;
  }
  return o;
}
/** CVSS vektörüne göre ağdan kullanılabiliyor mu; tek bir "ağdan" puanı bile yeter. */
const yerelMi = (k: Kayit) => { const v = k.cvss.map((c) => /\/AV:([NALP])/.exec(c.vektor)?.[1]).filter(Boolean); return v.length > 0 && !v.includes('N'); };
export const ozet = (k: Kayit): Ozet => ({
  id: k.id, baslik: k.baslik, urun: urunAdi(k), tarih: olayTarihi(k), oncelik: k.oncelik, nedenler: k.nedenler, roller: k.roller, kaynaklar: k.kaynaklar,
  ...(k.cvss.length ? { cvss: enYuksek(k)!.puan } : {}),
  ...(k.epss ? { epss: k.epss.olasilik } : {}),
  ...(k.kev ? { son: k.kev.son } : {}),
  ...(yerelMi(k) ? { yerel: 1 as const } : {}),
});
export const EN_COK = 7000;
/** Akışa önceliği olan kayıtlar ve son 7 günün geri kalanı (orta, düşük, puan bekleyen) girer; daha eskisi dizinde durur ki arama ve izleme onları da bulsun. */
export function cikar(h: Havuz, kaynaklar: KaynakDurumu[], uretim: string, gun: number): { akis: Akis; dizin: Dizin; secilen: Kayit[] } {
  const once = (n: number) => new Date(Date.parse(uretim) - n * 864e5).toISOString().slice(0, 10);
  const agirlik = { hemen: 0, hafta: 1, planla: 2, izle: 3 };
  const pencerede = [...h.values()].filter((k) => olayTarihi(k) >= once(gun) || (k.oncelik === 'hemen' && olayTarihi(k) >= once(45)));
  pencerede.sort((a, b) => olayTarihi(b).localeCompare(olayTarihi(a)) || (enYuksek(b)?.puan ?? 0) - (enYuksek(a)?.puan ?? 0) || a.id.localeCompare(b.id));
  const secilen = pencerede.filter((k) => k.oncelik !== 'izle' || olayTarihi(k) >= once(7)).sort((a, b) => agirlik[a.oncelik] - agirlik[b.oncelik]).slice(0, EN_COK);
  return {
    akis: { surum: 1, uretim, kaynaklar, kayitlar: secilen.map(ozet) } as Akis,
    dizin: pencerede.map((k) => [k.id, urunAdi(k), k.oncelik, olayTarihi(k), ...(yerelMi(k) ? [1 as const] : [])] as Dizin[number]),
    secilen,
  };
}
