import { paketAdlari, paketBak, paketSatirlari, ureticiSurumu, type PaketTablo } from './dagitim';
import { surumBak, surumSonuc, urunMu, type Sonuc, type Surumler } from './surum';
import { eslesir } from './suz';
import type { Ozet, Seviye } from './tur';

/** Kullanıcının izlediği ürün. dagitim varsa ad kaynak paketin, surum da paketin sürümüdür. acik: internete açık. */
export type Izleme = { ad: string; surum?: string; dagitim?: string; acik?: boolean };
export type Hukum = { ad: string; sonuc: Sonuc };
export type Tablolar = { surum: Surumler | null; paket: PaketTablo | null };
export const izlemeAdi = (x: Izleme) => [x.ad, x.surum].filter(Boolean).join(' ');

const paketSatiri = (x: Izleme, id: string, p: PaketTablo | null) => (x.dagitim ? paketSatirlari(p, x.ad, x.dagitim)?.find((s) => s[4].includes(id)) : undefined);
/** Kayıt bu izlemeye giriyor mu: adı geçiyor ya da dağıtım bu paket için duyuru yayımlamış. */
export function yakalar(x: Izleme, id: string, yazi: string, p: PaketTablo | null = null): boolean {
  if (!x.dagitim) return eslesir(x.ad, yazi);
  // "linux" izleyen Ubuntu kullanıcısına Red Hat Enterprise Linux'un kendi kaydı gelmesin; ortak açığın duyurusu varsa o zaten yakalar.
  return !!paketSatiri(x, id, p) || (!/^red hat\b/i.test(yazi) && paketAdlari(x.ad).some((ad) => eslesir(ad, yazi)));
}
/** Dağıtımın duyurusu varsa o belirler. Yoksa üretici sürümü ancak "etkilenmiyor" diyebilir: etkilenen aralıktaki paketi dağıtım yamalamış olabilir. */
function paketSonuc(x: Izleme, id: string, t: Tablolar): Sonuc {
  if (!t.paket) return { durum: 'belirsiz' };
  const s = paketSatiri(x, id, t.paket);
  if (s) {
    const r = paketBak(x.surum!, s[0], x.dagitim!, x.ad);
    if (r === 'yamali') return { durum: 'etkilenmiyor', duyuru: s[1] };
    return r === 'guncelle' ? { durum: 'etkileniyor', duzeltilen: s[0], duyuru: s[1], ...(s[3] ? { pro: true } : {}) } : { durum: 'belirsiz' };
  }
  const v = ureticiSurumu(x.surum!);
  const l = t.surum && Object.hasOwn(t.surum, id) ? t.surum[id].filter((a) => paketAdlari(x.ad).some((ad) => urunMu(ad, a))) : [];
  return v && l.length && surumSonuc(v, l).durum === 'etkilenmiyor' ? { durum: 'etkilenmiyor' } : { durum: 'belirsiz' };
}
const sonucu = (x: Izleme, id: string, t: Tablolar): Sonuc => (x.dagitim ? paketSonuc(x, id, t) : surumBak(x.ad, x.surum!, t.surum![id]));

/** Bu kaydı yakalayan izlemelerden sürümü yazılmış olanların sonucu; en kötüsü gösterilir. */
export function hukumBul(id: string, yazi: string, izleme: Izleme[], t: Tablolar): Hukum | undefined {
  const l = izleme.flatMap((x): Hukum[] => (x.surum && (x.dagitim ? t.paket : t.surum) && yakalar(x, id, yazi, t.paket) ? [{ ad: izlemeAdi(x), sonuc: sonucu(x, id, t) }] : []));
  return l.find((x) => x.sonuc.durum === 'etkileniyor') ?? l.find((x) => x.sonuc.durum === 'belirsiz') ?? l[0];
}
/**
 * İzlenenlerden haber verilecekler. Bir kayıt ancak onu yakalayan bütün izlemelerin sürümü yazılmışsa
 * ve hepsi kesin "etkilenmiyor" ise susturulur; şüphede haber verilir. İnternete açık ürünlerin haberi başa geçer.
 */
export function haberAyir(yeni: Ozet[], izleme: Izleme[], t: Tablolar): { haber: Ozet[]; susan: Ozet[] } {
  const haber: Ozet[] = [];
  const susan: Ozet[] = [];
  const acik = new Set<string>();
  for (const k of yeni) {
    const yazi = `${k.urun} | ${k.baslik}`;
    const uyan = izleme.filter((x) => yakalar(x, k.id, yazi, t.paket));
    if (!uyan.length) continue;
    const temiz = uyan.every((x) => !!x.surum && !!(x.dagitim ? t.paket : t.surum) && sonucu(x, k.id, t).durum === 'etkilenmiyor');
    if (uyan.some((x) => x.acik)) acik.add(k.id);
    (temiz ? susan : haber).push(k);
  }
  return { haber: [...haber.filter((k) => acik.has(k.id)), ...haber.filter((k) => !acik.has(k.id))], susan };
}

const YUKARI: Record<Seviye, Seviye> = { hemen: 'hemen', hafta: 'hafta', planla: 'hafta', izle: 'planla' };
/**
 * İnternete açık işaretli üründe öncelik bir basamak yükselir. "Hemen" yalnızca doğrulanmış saldırı demektir, oraya yükseltilmez.
 * Ağdan kullanılamayan açık (yerel) ve ürününü etkilemediği kesin olan kayıt yükselmez.
 */
export function acikSeviye(k: Pick<Ozet, 'id' | 'oncelik' | 'yerel'>, yazi: string, izleme: Izleme[], t: Tablolar): { acik: boolean; seviye: Seviye } {
  const acik = izleme.some((x) => x.acik && yakalar(x, k.id, yazi, t.paket) && !(x.surum && (x.dagitim ? t.paket : t.surum) && sonucu(x, k.id, t).durum === 'etkilenmiyor'));
  return { acik, seviye: acik && !k.yerel ? YUKARI[k.oncelik] : k.oncelik };
}
