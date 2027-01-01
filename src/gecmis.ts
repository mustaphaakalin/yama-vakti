import AsyncStorage from '@react-native-async-storage/async-storage';
import { acikSeviye, hukumBul, izlemeAdi, yakalar, type Izleme, type Tablolar } from './hukum';
import type { Isler } from './store';
import type { Dizin, Ozet, Seviye } from './tur';

/** Sürümü yazılmış ürünlerin o andaki sonucu. Yalnızca cihazda durur; hiçbir yere gönderilmez. */
export type Bulgu = [id: string, urun: string, seviye: Seviye];
export type Neden = 'isaret' | 'sonuc' | 'belirsiz' | 'izleme' | 'liste';
export type Tarama = {
  /** Taramanın zamanı ve kullanılan verinin zamanı. */
  t: string; v: string;
  /** O gün izlenen ürünler, sürümleriyle. */
  u: string[];
  /** Etkilenen açık işler ve sayıları; belirlenemeyen ve etkilenmeyen kayıt sayısı. Eski taramalarda e kısaltılır, sayılar kalır. */
  e: Bulgu[]; n: number; b: number; h: number;
  /** Öncekine göre yeni çıkan kayıtlar ve artık listede olmayanlar, nedeniyle. İlk taramada null. */
  y: string[] | null; k: [id: string, urun: string, neden: Neden][];
};
const SAKLA = 'yamavakti.tarama.v1';
export const EN_COK_TARAMA = 30;
/** Android'de tek kayıt 2 MB'ı geçemez: karşılaştırma yalnızca son taramayla yapıldığı için tam liste onda durur. */
export const EN_COK_BULGU = 4000;
const ESKIDE = 200;
const AGIRLIK: Record<Seviye, number> = { hemen: 0, hafta: 1, planla: 2, izle: 3 };

export function taramaYap(x: { akis: Ozet[]; dizin: Dizin; uretim: string; izleme: Izleme[]; isler: Isler; tablo: Tablolar; simdi: string; onceki?: Tarama }): Tarama {
  const iz = x.izleme.filter((z) => z.surum);
  const kayit = new Map<string, { yazi: string; k: Pick<Ozet, 'id' | 'oncelik' | 'yerel'> }>();
  for (const k of x.akis) kayit.set(k.id, { yazi: `${k.urun} | ${k.baslik}`, k });
  for (const d of x.dizin) if (!kayit.has(d[0])) kayit.set(d[0], { yazi: d[1], k: { id: d[0], oncelik: d[2], ...(d[4] ? { yerel: 1 } : {}) } });
  const durum = new Map<string, 'etkileniyor' | 'belirsiz' | 'etkilenmiyor'>();
  const e: Bulgu[] = [];
  for (const [id, { yazi, k }] of kayit) {
    const h = hukumBul(id, yazi, iz, x.tablo);
    if (!h) continue;
    durum.set(id, h.sonuc.durum);
    if (h.sonuc.durum === 'etkileniyor' && !x.isler[id]) e.push([id, h.ad, acikSeviye(k, yazi, iz, x.tablo).seviye]);
  }
  e.sort((a, b) => AGIRLIK[a[2]] - AGIRLIK[b[2]] || b[0].localeCompare(a[0], 'en', { numeric: true }));
  const say = (d: string) => [...durum].filter(([id, z]) => z === d && !x.isler[id]).length;
  const simdi = new Set(e.map((z) => z[0]));
  const once = new Set(x.onceki?.e.map((z) => z[0]));
  const neden = (id: string): Neden => {
    if (x.isler[id]) return 'isaret';
    const k = kayit.get(id);
    if (!k) return 'liste';
    const d = durum.get(id);
    return d === 'etkilenmiyor' ? 'sonuc' : d === 'belirsiz' ? 'belirsiz' : iz.some((z) => yakalar(z, id, k.yazi, x.tablo.paket)) ? 'belirsiz' : 'izleme';
  };
  return {
    t: x.simdi, v: x.uretim, u: iz.map(izlemeAdi), e: e.slice(0, EN_COK_BULGU), n: e.length, b: say('belirsiz'), h: say('etkilenmiyor'),
    y: x.onceki ? e.slice(0, EN_COK_BULGU).filter((z) => !once.has(z[0])).map((z) => z[0]) : null,
    k: (x.onceki?.e ?? []).filter((z) => !simdi.has(z[0])).map((z) => [z[0], z[1], neden(z[0])]),
  };
}
export const taramaOku = async (): Promise<Tarama[]> => {
  try { const l = JSON.parse((await AsyncStorage.getItem(SAKLA)) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; }
};
/** En yeni başta. Aynı veriyle, aynı ürünlerle yinelenen ve hiçbir şeyi değiştirmeyen tarama öncekinin yerine geçer. */
export function taramaEkle(l: Tarama[], y: Tarama): Tarama[] {
  const o = l[0];
  const ayni = !!o && !y.y?.length && !y.k.length && o.v === y.v && o.u.join('|') === y.u.join('|');
  // Yeni çıkanların satırı eski taramada da gösterilir; gerisi en önceliklilerle sınırlanır.
  const kisalt = (z: Tarama): Tarama => { const yeni = new Set((z.y ?? []).slice(0, ESKIDE)); let n = 0; return { ...z, e: z.e.filter((w) => yeni.has(w[0]) || n++ < ESKIDE), k: z.k.slice(0, ESKIDE * 2) }; };
  return [ayni ? { ...y, y: o.y, k: o.k } : y, ...(ayni ? l.slice(1) : l).map(kisalt)].slice(0, EN_COK_TARAMA);
}
export const taramaYaz = (l: Tarama[]) => (l.length ? AsyncStorage.setItem(SAKLA, JSON.stringify(l)) : AsyncStorage.removeItem(SAKLA));
