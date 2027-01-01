import { parcala } from './surum';

/** [sürüm dalı, desteğin bittiği gün veya '', bitti mi (1/0, -1 bilinmiyor), daldaki son sürüm veya ''] */
export type DestekUrun = { ad: string; no: string; t: string[]; l: [string, string, 1 | 0 | -1, string][] };
export type Destek = { no: string; dal: string; tarih: string; bitti: boolean };
const yaz = (s: string) => s.toLocaleLowerCase('en').replace(/ı/g, 'i').replace(/[\s_\-]+/g, ' ').trim();

/**
 * Yalnızca ürün adı birebir tutuyor ve sürüm tek bir dala oturuyorsa sonuç verir; emin değilse susar.
 * "7.2.4" için 7.2 dalı 7 dalından önce gelir.
 */
export function destekBak(ad: string, surum: string, l: DestekUrun[] | null, simdi: number): Destek | null {
  const v = parcala(surum);
  const a = yaz(ad);
  const u = l?.find((x) => [x.ad, x.no, ...x.t].some((y) => yaz(y) === a));
  if (!v || !u) return null;
  const dal = u.l
    .map((x) => ({ x, p: /^\d+(\.\d+)*$/.test(x[0]) ? parcala(x[0])! : null }))
    .filter(({ p }) => p && p.length <= v.length && p.every((y, i) => v[i] === y))
    .sort((p, q) => q.p!.length - p.p!.length)[0]?.x;
  if (!dal) return null;
  const [dalAdi, tarih, bitti] = dal;
  if (tarih) return { no: u.no, dal: dalAdi, tarih, bitti: Date.parse(`${tarih}T23:59:59Z`) < simdi };
  return bitti === 1 ? { no: u.no, dal: dalAdi, tarih: '', bitti: true } : null;
}
