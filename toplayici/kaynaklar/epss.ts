import { gunzipSync } from 'node:zlib';
import { getir } from '../ag';

const ADRES = process.env.EPSS_ADRES ?? 'https://epss.empiricalsecurity.com/epss_scores-current.csv.gz';
export type Epss = { tarih: string; puan: Map<string, [number, number]> };
export function epssOku(csv: string): Epss {
  const puan = new Map<string, [number, number]>();
  const tarih = /score_date:([\d-]{10})/.exec(csv.slice(0, 300))?.[1] ?? '';
  for (const s of csv.split('\n')) {
    if (!s.startsWith('CVE-')) continue;
    const [id, a, b] = s.split(',');
    if (Number.isFinite(+a) && Number.isFinite(+b)) puan.set(id, [+a, +b]);
  }
  if (!puan.size) throw new Error('EPSS dosyası boş');
  return { tarih, puan };
}
export async function epssGetir() {
  const b = Buffer.from(await (await getir(ADRES)).arrayBuffer());
  return epssOku((b[0] === 0x1f ? gunzipSync(b, { maxOutputLength: 200 << 20 }) : b).toString('utf8'));
}
