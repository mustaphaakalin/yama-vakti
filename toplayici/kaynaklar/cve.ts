import type { Cvss, Kayit, Urun } from '../../src/tur';
import { araliklar } from '../../src/surum';
import { getir, json } from '../ag';
import { duz, guvenliUrl, iso, kes } from '../metin';

const HAM = 'https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves';
export const cveUrl = (id: string) => {
  const [, yil, no] = id.split('-');
  return `${HAM}/${yil}/${no.slice(0, -3)}xxx/${id}.json`;
};

export type Degisim = { fetchTime: string; new: { cveId: string }[]; updated: { cveId: string }[] };
/** Yarıda kesilmiş deltaLog metninden tam olan girdileri okur. */
export function deltaOku(yazi: string): Degisim[] {
  const son = yazi.lastIndexOf('\n  },');
  const tam = yazi.trimEnd().endsWith(']') ? yazi : son < 0 ? '[]' : `${yazi.slice(0, son)}\n  }]`;
  return JSON.parse(tam);
}
/** Günlük en yeniden eskiye sıralıdır ve 35 MB'tır; baştan yalnızca gerektiği kadarı istenir. */
export async function degisenler(sonra: string): Promise<{ yeni: string[]; guncel: string[]; imlec: string }> {
  let girdi: Degisim[] = [];
  for (let boy = 1 << 20; ; boy *= 4) {
    const r = await getir(`${HAM}/deltaLog.json`, { range: `bytes=0-${boy - 1}`, 'accept-encoding': 'identity' });
    girdi = deltaOku(await r.text());
    if (r.status === 200 || boy >= 64 << 20 || (girdi.length && girdi[girdi.length - 1].fetchTime <= sonra)) break;
  }
  const g = girdi.filter((x) => x.fetchTime > sonra);
  const topla = (a: 'new' | 'updated') => [...new Set(g.flatMap((x) => x[a].map((y) => y.cveId)))];
  return { yeni: topla('new'), guncel: topla('updated'), imlec: girdi[0]?.fetchTime ?? sonra };
}

const puanlar = (metrics: any[] = [], kaynak: string): Cvss[] =>
  metrics.flatMap((m) =>
    ['cvssV4_0', 'cvssV3_1', 'cvssV3_0'].flatMap((a) =>
      typeof m[a]?.baseScore === 'number' ? [{ puan: m[a].baseScore, surum: String(m[a].version ?? a.slice(5).replace('_', '.')), vektor: String(m[a].vectorString ?? ''), kaynak }] : [],
    ),
  );

/** CVE kayıtları serbestçe kullanılabildiği için üretici metni buradan alınır; üretici siteleri yeniden yayına izin vermez. */
const metin = (l: any[] | undefined) => {
  const x = (l ?? []).find((y) => /^en/i.test(y.lang ?? 'en'))?.value;
  return x ? kes(duz(String(x)), 1500) || undefined : undefined;
};
const URETICI = /^(sec\.cloudapps\.cisco\.com|fortiguard\.fortinet\.com|support\.broadcom\.com|cert-portal\.siemens\.com|me\.sap\.com|access\.redhat\.com|msrc\.microsoft\.com)$/;
const ureticiBul = (l: any[] | undefined): string | undefined => {
  const u = (l ?? []).filter((r) => guvenliUrl(r.url));
  return (u.find((r) => r.tags?.includes('vendor-advisory')) ?? u.find((r) => URETICI.test(new URL(r.url).hostname)))?.url;
};
const bos = (s: unknown) => !s || /^(n\/a|unknown|unspecified)$/i.test(String(s).trim());

export function cveOku(d: any): Kayit | null {
  if (d?.cveMetadata?.state !== 'PUBLISHED') return null;
  const m = d.cveMetadata;
  const cna = d.containers?.cna ?? {};
  const adp: any[] = d.containers?.adp ?? [];
  const cisa = adp.find((a) => a.providerMetadata?.shortName === 'CISA-ADP');

  const birlesik = new Map<string, Urun>();
  for (const a of cna.affected ?? []) {
    const satici = bos(a.vendor) ? '' : kes(String(a.vendor), 80);
    const ad = bos(a.product) ? kes(String(a.packageName ?? ''), 100) : kes(String(a.product), 100);
    if (!satici && !ad) continue;
    const u = birlesik.get(`${satici}|${ad}`) ?? { satici, urun: ad, etkilenen: [], duzeltilen: [] };
    birlesik.set(`${satici}|${ad}`, u);
    for (const v of a.versions ?? []) {
      // Çekirdek kayıtlarındaki commit özetleri kullanıcıya bir şey söylemez.
      if (v.versionType === 'git') continue;
      const bas = bos(v.version) || v.version === '0' ? '' : String(v.version);
      if (v.status === 'affected') {
        if (v.lessThan && v.lessThan !== '*') {
          u.duzeltilen.push(String(v.lessThan));
          u.etkilenen.push(`${bas ? `${bas} – ` : ''}< ${v.lessThan}`);
        } else if (v.lessThanOrEqual && v.lessThanOrEqual !== '*') u.etkilenen.push(`${bas ? `${bas} – ` : ''}≤ ${v.lessThanOrEqual}`);
        else if (bas) u.etkilenen.push(bas);
      }
    }
  }
  const urunler = [...birlesik.values()].slice(0, 12).map((u) => ({
    ...u,
    etkilenen: [...new Set(u.etkilenen)].slice(0, 12).map((x) => kes(x, 80)),
    duzeltilen: [...new Set(u.duzeltilen)].slice(0, 12).map((x) => kes(x, 40)),
  }));

  const aciklama = String((cna.descriptions ?? []).find((x: any) => /^en/i.test(x.lang))?.value ?? cna.descriptions?.[0]?.value ?? '').trim();
  const secenek = cisa?.metrics?.find((x: any) => x.other?.type === 'ssvc')?.other?.content?.options ?? [];
  const s = Object.assign({}, ...secenek);
  const cwe = [cna, ...adp].flatMap((c: any) => (c.problemTypes ?? []).flatMap((p: any) => (p.descriptions ?? []).map((x: any) => x.cweId ?? /CWE-\d+/.exec(x.description ?? '')?.[0])));

  return {
    id: m.cveId,
    baslik: kes(String(cna.title ?? '').trim() || aciklama.split(/(?<=[.!?])\s|\n/)[0] || m.cveId, 180),
    aciklama: kes(aciklama, 2400),
    yayin: iso(m.datePublished),
    guncel: iso(m.dateUpdated),
    urunler,
    paketler: [],
    araliklar: (cna.affected ?? []).slice(0, 40).map(araliklar),
    cvss: [...puanlar(cna.metrics, m.assignerShortName ?? 'CNA'), ...puanlar(cisa?.metrics, 'CISA-ADP')],
    cwe: [...new Set(cwe.filter((x: any): x is string => /^CWE-\d+$/.test(x ?? '')))],
    ssvc: s.Exploitation ? { istismar: String(s.Exploitation), otomatik: String(s.Automatable ?? ''), etki: String(s['Technical Impact'] ?? '') } : undefined,
    bildirimler: [],
    baglantilar: [...new Set((cna.references ?? []).map((r: any) => r.url).filter(guvenliUrl) as string[])].slice(0, 12),
    cozum: metin(cna.solutions),
    gecici: metin(cna.workarounds),
    uretici: ureticiBul(cna.references),
    kaynaklar: ['cve'],
    roller: [],
    oncelik: 'izle',
    nedenler: [],
  };
}
export const cveGetir = async (id: string) => cveOku(await json(cveUrl(id)));
