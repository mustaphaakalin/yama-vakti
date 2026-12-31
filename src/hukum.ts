import { surumBak, type Sonuc, type Surumler } from './surum';
import { eslesir, izlenenler } from './suz';
import type { Ozet } from './tur';

export type Hukum = { ad: string; sonuc: Sonuc };
/** Bu kaydı yakalayan izlemelerden sürümü yazılmış olanların sonucu; en kötüsü gösterilir. */
export function hukumBul(id: string, yazi: string, izlenen: string[], surumler: Record<string, string>, tablo: Surumler | null): Hukum | undefined {
  if (!tablo) return undefined;
  const l = izlenen.flatMap((ad): Hukum[] => {
    const v = surumler[ad.toLocaleLowerCase('en')];
    return v && eslesir(ad, yazi) ? [{ ad: `${ad} ${v}`, sonuc: surumBak(ad, v, tablo[id]) }] : [];
  });
  return l.find((x) => x.sonuc.durum === 'etkileniyor') ?? l.find((x) => x.sonuc.durum === 'belirsiz') ?? l[0];
}
/**
 * İzlenenlerden haber verilecekler. Bir kayıt ancak onu yakalayan bütün izlemelerin sürümü yazılmışsa
 * ve hepsi kesin "etkilenmiyor" ise susturulur; şüphede haber verilir.
 */
export function haberAyir(yeni: Ozet[], izlenen: string[], surumler: Record<string, string>, tablo: Surumler | null): { haber: Ozet[]; susan: Ozet[] } {
  const haber: Ozet[] = [];
  const susan: Ozet[] = [];
  for (const k of izlenenler(yeni, izlenen)) {
    const yazi = `${k.urun} | ${k.baslik}`;
    const uyan = izlenen.filter((ad) => eslesir(ad, yazi));
    const temiz = !!tablo && uyan.every((ad) => { const v = surumler[ad.toLocaleLowerCase('en')]; return !!v && surumBak(ad, v, tablo[k.id]).durum === 'etkilenmiyor'; });
    (temiz ? susan : haber).push(k);
  }
  return { haber, susan };
}
