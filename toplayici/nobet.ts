/**
 * Nöbetçi: yayındaki veriye dışarıdan bakar, bozulan bir şey varsa yazar. .github/workflows/nobet.yml çalıştırır.
 *   node toplayici/nobet.ts --calistir   sorunları nobet.md dosyasına yazar; sorun yoksa dosya oluşmaz
 * Paket kurmadan çalışsın diye yalnızca tür içe aktarır.
 */
import { writeFileSync } from 'node:fs';
import type { Akis, Bildirim } from '../src/tur';

const SAAT = 36e5;
const AD: Record<string, string> = { kev: 'CISA KEV', sgb: 'SGB', cve: 'CVE.org', nvd: 'NVD', epss: 'EPSS', euvd: 'EUVD', ghsa: 'GitHub', ics: 'CISA ICS', rhsa: 'Red Hat', debian: 'Debian', ubuntu: 'Ubuntu' };
const saat = (ms: number) => `${Math.floor(ms / SAAT)} saattir`;

export function sorunlar(akis: Akis | null, bildirimler: Bildirim[] | null, simdi: number): string[] {
  if (!akis || !bildirimler) return ['yamavakti.com üzerindeki veri okunamıyor.'];
  const l: string[] = [];
  const yas = simdi - Date.parse(akis.uretim);
  // Veri 15 dakikada bir yenilenir; tek tük aksama sorun sayılmaz.
  if (!(yas < 1.5 * SAAT)) l.push(`Veri ${Math.floor(yas / 60000)} dakikadır yenilenmiyor. Son yenileme: ${akis.uretim}`);
  for (const k of akis.kaynaklar) {
    if (k.durum === 'tamam') continue;
    const s = k.son ? simdi - Date.parse(k.son) : Infinity;
    if (s >= 6 * SAAT) l.push(`${AD[k.id] ?? k.id} ${k.son ? `${saat(s)} alınamıyor` : 'hiç alınamadı'}.`);
  }
  // Kaynak "çalışıyor" görünse de yeni kayıt gelmiyorsa biçimi değişmiş olabilir. Uzun tatiller hesaba katılmıştır.
  const gun = (t?: string) => (t ? (simdi - Date.parse(t.slice(0, 10))) / (24 * SAAT) : Infinity);
  const enYeni = (x: string[]) => [...x].sort().at(-1);
  const sgb = enYeni(bildirimler.filter((b) => b.kaynak === 'sgb').map((b) => b.tarih));
  if (gun(sgb) > 11) l.push(`SGB'den 10 günden uzun süredir yeni bildirim gelmedi. Son bildirim: ${sgb?.slice(0, 10) ?? 'yok'}`);
  const cve = enYeni(akis.kayitlar.map((k) => k.tarih));
  if (gun(cve) > 3) l.push(`İki günden uzun süredir yeni zafiyet kaydı gelmedi. Son kayıt: ${cve?.slice(0, 10) ?? 'yok'}`);
  return l;
}

async function calistir() {
  const al = async (ad: string) => {
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(`https://yamavakti.com/veri/${ad}.json`, { signal: AbortSignal.timeout(30_000) });
        if (r.ok) return await r.json();
      } catch {}
      await new Promise((r) => setTimeout(r, 10_000));
    }
    return null;
  };
  const l = process.argv.includes('--sinama') ? ['Bu bir sınamadır; gerçek bir arıza yok.'] : sorunlar(await al('akis'), await al('bildirimler'), Date.now());
  console.log(l.length ? l.join('\n') : 'Sorun yok');
  if (l.length) writeFileSync('nobet.md', l.map((x) => `- ${x}`).join('\n'));
}
if (process.argv.includes('--calistir')) void calistir();
