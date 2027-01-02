import { siddet } from './suz';
import type { Ozet } from './tur';

/** Haftalık özet: akıştan hesaplanır, ayrı dosya gerekmez. Sınırlar iki uçta da dahildir (YYYY-AA-GG). */
export type HaftaOzeti = { bas: string; son: string; toplam: number; kritik: number; yuksek: number; istismar: Ozet[]; tarihler: Ozet[]; urunler: [string, number][] };
const ekle = (g: string, n: number) => new Date(Date.parse(`${g}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export function haftaOzeti(kayitlar: Ozet[], son: string): HaftaOzeti {
  const bas = ekle(son, -6);
  const l = kayitlar.filter((k) => k.tarih >= bas && k.tarih <= son);
  const say = new Map<string, number>();
  for (const k of l) if (k.oncelik !== 'izle') say.set(k.urun, (say.get(k.urun) ?? 0) + 1);
  const puan = (a: Ozet, b: Ozet) => (b.cvss ?? 0) - (a.cvss ?? 0);
  return {
    bas, son, toplam: l.length,
    kritik: l.filter((k) => siddet(k) === 'kritik').length,
    yuksek: l.filter((k) => siddet(k) === 'yuksek').length,
    istismar: l.filter((k) => k.oncelik === 'hemen').sort(puan),
    tarihler: kayitlar.filter((k) => k.son && k.son > son && k.son <= ekle(son, 7)).sort((a, b) => a.son!.localeCompare(b.son!) || puan(a, b)),
    urunler: [...say].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5),
  };
}
/**
 * Günlük özet: önceki özetten sonra listeye girenler. Dün akşamki özetten sonra gelen kayıt dünün tarihini taşır; `gorulen` sayesinde
 * o da bu akşam sayılır, hiçbir kayıt iki özetin arasına düşmez.
 */
export type GunOzeti = { toplam: number; kritik: number; yuksek: number; istismar: Ozet[]; kritikler: Ozet[]; gorulen: string[] };
export function gunOzeti(kayitlar: Ozet[], gun: string, gorulen?: string[]): GunOzeti {
  const pencere = kayitlar.filter((k) => k.tarih >= ekle(gun, -1) && k.tarih <= gun);
  const g = new Set(gorulen ?? pencere.filter((k) => k.tarih < gun).map((k) => k.id));
  const l = pencere.filter((k) => !g.has(k.id));
  const kritik = l.filter((k) => siddet(k) === 'kritik');
  const hafta = (k: Ozet) => (k.oncelik === 'hafta' ? 1 : 0);
  return {
    toplam: l.length, kritik: kritik.length, yuksek: l.filter((k) => siddet(k) === 'yuksek').length,
    istismar: l.filter((k) => k.oncelik === 'hemen').sort((a, b) => (b.cvss ?? 0) - (a.cvss ?? 0)),
    kritikler: kritik.filter((k) => k.oncelik !== 'hemen').sort((a, b) => hafta(b) - hafta(a) || (b.cvss ?? 0) - (a.cvss ?? 0)),
    gorulen: pencere.map((k) => k.id),
  };
}
/** Türkiye saatiyle 20:00'den sonra o günü, öncesinde null verir. */
export function bitenGun(simdi: Date): string | null {
  const tr = new Date(simdi.getTime() + 3 * 36e5);
  return tr.getUTCHours() >= 20 ? tr.toISOString().slice(0, 10) : null;
}
/** Türkiye saatiyle bugün. Özet pazartesi 09:00'dan sonra, biten haftayı (pazartesi–pazar) anlatır. */
export function bitenHafta(simdi: Date): string | null {
  const tr = new Date(simdi.getTime() + 3 * 36e5);
  return tr.getUTCDay() === 1 && tr.getUTCHours() >= 9 ? ekle(tr.toISOString().slice(0, 10), -1) : null;
}
