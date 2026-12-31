import type { DestekUrun } from '../../src/destek';
import { json } from '../ag';

/** endoflife.date (MIT): ürün sürümlerinin destek bitiş tarihleri. */
const gun = (x: unknown) => (/^\d{4}-\d\d-\d\d$/.test(String(x)) ? String(x) : '');
export function destekOku(d: any): DestekUrun[] {
  if (!Array.isArray(d?.result)) throw new Error('endoflife biçimi değişmiş');
  return d.result.flatMap((u: any): DestekUrun[] => {
    const l = (u.releases ?? []).map((r: any) => [String(r.name), gun(r.eolFrom), r.isEol === true ? 1 : r.isEol === false ? 0 : -1, r.latest?.name ? String(r.latest.name) : ''] as DestekUrun['l'][number]);
    return l.length ? [{ ad: String(u.label), no: String(u.name), t: (u.aliases ?? []).map(String), l }] : [];
  });
}
export const destekGetir = async () => destekOku(await json('https://endoflife.date/api/v1/products/full'));
