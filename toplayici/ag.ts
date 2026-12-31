/** Ağ yardımcıları: zaman aşımı, sınırlı yeniden deneme, boyut sınırı. */
export const KIMLIK = 'YamaVakti-toplayici/1.0 (+https://github.com/mustaphaakalin/yama-vakti)';
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EN_BUYUK = 80 * 1024 * 1024;

export async function getir(url: string, basliklar: Record<string, string> = {}, deneme = 3): Promise<Response> {
  let son: unknown;
  for (let i = 0; i < deneme; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': KIMLIK, ...basliklar }, signal: AbortSignal.timeout(60_000) });
      if (r.ok) {
        if (Number(r.headers.get('content-length') ?? 0) > EN_BUYUK) throw new Error(`Yanıt çok büyük: ${url}`);
        return r;
      }
      son = new Error(`HTTP ${r.status} ${new URL(url).hostname}`);
      // 4xx kalıcıdır; 403 (NVD sınırı) ve 429 beklemeyle düzelebilir.
      if (r.status < 500 && r.status !== 429 && r.status !== 403) break;
      await bekle(Math.min(Number(r.headers.get('retry-after') ?? 0) * 1000 || 3000 * 2 ** i, 40_000));
    } catch (e) {
      son = e;
      await bekle(1000 * 2 ** i);
    }
  }
  throw son;
}
export const json = async <T = any>(url: string, b?: Record<string, string>, deneme?: number): Promise<T> => (await getir(url, b, deneme)).json() as Promise<T>;

/** Sınırlı sayıda işi aynı anda yürütür; tek kaydın hatası öbürlerini durdurmaz. */
export async function sirayla<A, B>(liste: A[], n: number, is: (a: A) => Promise<B>): Promise<{ sonuc: B[]; hata: number }> {
  const sonuc: B[] = [];
  let i = 0;
  let hata = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, liste.length) }, async () => {
      while (i < liste.length) {
        const a = liste[i++];
        try {
          sonuc.push(await is(a));
        } catch {
          hata++;
        }
      }
    }),
  );
  return { sonuc, hata };
}
export { bekle };
