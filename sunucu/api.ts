/**
 * Sitenin çalışan tek sunucu kodu: /api/v1/cve/{id} ve /api/v1/check. Geri kalan her şey durağan dosyadır.
 * Kotası dolar veya hata verirse yalnızca bu iki adres etkilenir; site ve uygulama çalışmaya devam eder.
 * Sorgulanan ürün ve sürüm hiçbir yere yazılmaz.
 */
import { dilim, type Kayit } from '../src/tur';
import { parcala, yaz } from '../src/surum';
import { ayrinti, kova, sorgula, type Kova } from './bicim';

type Ortam = { ASSETS: { fetch: (r: Request | string) => Promise<Response> } };
const BASLIK = {
  'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=31536000',
};
const cevap = (v: unknown, durum = 200, sakla = 'public, max-age=300') => new Response(JSON.stringify(v), { status: durum, headers: { ...BASLIK, 'Cache-Control': durum === 200 ? sakla : 'no-store' } });
const hata = (durum: number, code: string, message: string) => cevap({ error: { code, message, documentation: 'https://yamavakti.com/api-en' } }, durum);

export async function istek(r: Request, env: Ortam): Promise<Response> {
  const u = new URL(r.url);
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: BASLIK });
  if (r.method !== 'GET' && r.method !== 'HEAD') return hata(405, 'method_not_allowed', 'Use GET.');
  const oku = async <T>(yol: string): Promise<T> => {
    const y = await env.ASSETS.fetch(new Request(new URL(yol, u.origin)));
    if (!y.ok) throw new Error(`${yol} ${y.status}`);
    return y.json() as Promise<T>;
  };
  const m = /^\/api\/v1\/cve\/([^/]+?)(?:\.json)?\/?$/.exec(u.pathname);
  if (m) {
    const id = m[1].toUpperCase();
    const no = /^CVE-\d{4}-\d{4,8}$/.test(id) ? id : /^GHSA(-[\dA-Z]{4}){3}$/.test(id) ? `GHSA${id.slice(4).toLowerCase()}` : null;
    if (!no) return hata(400, 'invalid_id', 'Expected an id like CVE-2026-12345.');
    const [d, v] = await Promise.all([oku<Record<string, Kayit>>(`/veri/ayrinti/${dilim(no)}.json`), oku<{ updated: string }>('/api/v1/summary.json')]);
    if (!Object.hasOwn(d, no)) return hata(404, 'not_found', `${no} is not in the current window. Older and low-priority records are not kept; see https://www.cve.org/CVERecord?id=${no}`);
    return cevap(ayrinti(d[no], v.updated));
  }
  if (/^\/api\/v1\/check\/?$/.test(u.pathname)) {
    const urun = (u.searchParams.get('product') ?? '').trim();
    const surum = (u.searchParams.get('version') ?? '').trim();
    if (yaz(urun).length < 2 || urun.length > 120) return hata(400, 'invalid_product', 'Give a product name, e.g. product=FortiOS');
    if (!parcala(surum)) return hata(400, 'invalid_version', 'Give a version number, e.g. version=7.2.4');
    return cevap(sorgula(urun, surum, await oku<Kova>(`/api/v1/products/${kova(yaz(urun))}.json`)));
  }
  return hata(404, 'not_found', 'Unknown address.');
}
export default {
  async fetch(r: Request, env: Ortam): Promise<Response> {
    try { return await istek(r, env); } catch (e) { console.error(String((e as Error)?.message).slice(0, 200)); return hata(503, 'unavailable', 'Temporarily unavailable, try again shortly.'); }
  },
};
