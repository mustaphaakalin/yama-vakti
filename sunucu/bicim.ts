/**
 * Herkese açık API'nin biçimi (/api/v1). Alan adları İngilizcedir ve sözdür: v1 içinde alan eklenebilir,
 * var olan alan silinmez ve anlamı değişmez. Uygulamanın kendi dosyaları (/veri) bu söze dahil değildir.
 */
import { destekBak, type DestekUrun } from '../src/destek';
import { enYuksek } from '../src/oncelik';
import { SITE } from '../src/suz';
import { surumSonuc, urunAdlari, yaz, type Surumler, type UrunAralik } from '../src/surum';
import type { Akis, Kayit, KaynakId, Neden, Ozet, Rol, Seviye } from '../src/tur';

export const ONCELIK: Record<Seviye, string> = { hemen: 'now', hafta: 'this_week', planla: 'plan', izle: 'not_urgent' };
export const NEDEN: Record<Neden, string> = {
  kev: 'cisa_kev', euvd: 'euvd_exploited', ssvc: 'cisa_ssvc_active', fidye: 'ransomware', epss50: 'epss_50', pocOtomatik: 'poc_automatable',
  kritikPoc: 'critical_poc', kritikOtomatik: 'critical_automatable', epss10: 'epss_10', cvss7: 'cvss_7', sgb: 'sgb_bulletin', puanYok: 'not_scored', dusuk: 'below_thresholds',
};
export const ALAN: Record<Rol, string> = { sistem: 'system', yazilim: 'software', ag: 'network', donanim: 'hardware' };
export const KAYNAK: Record<KaynakId, string> = { cve: 'cve.org', kev: 'cisa_kev', sgb: 'sgb', nvd: 'nvd', epss: 'epss', euvd: 'euvd', ghsa: 'github', ics: 'cisa_ics', rhsa: 'redhat', debian: 'debian', ubuntu: 'ubuntu' };
const KAYNAK_ADRES: Record<KaynakId, string> = {
  cve: 'https://www.cve.org', kev: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', sgb: 'https://siberguvenlik.gov.tr', nvd: 'https://nvd.nist.gov', epss: 'https://www.first.org/epss',
  euvd: 'https://euvd.enisa.europa.eu', ghsa: 'https://github.com/advisories', ics: 'https://www.cisa.gov/news-events/ics-advisories', rhsa: 'https://access.redhat.com/security',
  debian: 'https://www.debian.org/security/', ubuntu: 'https://ubuntu.com/security/notices',
};
const ISTISMAR: Neden[] = ['kev', 'euvd', 'ssvc'];
const siddet = (p: number) => (p >= 9 ? 'critical' : p >= 7 ? 'high' : p >= 4 ? 'medium' : p > 0 ? 'low' : 'none');
const adres = (id: string) => `${SITE}/#${id}`;

/** Liste satırı. Değeri bilinmeyen alan null'dır; eksik alan olmaz ki Zabbix ve Grafana yolları kırılmasın. */
export const satir = (k: Ozet) => ({
  id: k.id, title: k.baslik, product: k.urun, date: k.tarih, priority: ONCELIK[k.oncelik], reasons: k.nedenler.map((n) => NEDEN[n]),
  exploited: k.nedenler.some((n) => ISTISMAR.includes(n)), ransomware: k.nedenler.includes('fidye'),
  cvss: k.cvss ?? null, severity: k.cvss === undefined ? null : siddet(k.cvss), epss: k.epss ?? null, cisa_due_date: k.son ?? null,
  fields: k.roller.map((r) => ALAN[r]), sources: k.kaynaklar.map((s) => KAYNAK[s]), url: adres(k.id),
});
export type Satir = ReturnType<typeof satir>;

/** Tek kaydın tamamı. */
export function ayrinti(k: Kayit, uretim: string) {
  const c = enYuksek(k);
  const s = satir({ id: k.id, baslik: k.baslik, urun: '', tarih: k.yayin.slice(0, 10), oncelik: k.oncelik, nedenler: k.nedenler, roller: k.roller, kaynaklar: k.kaynaklar, cvss: c?.puan, epss: k.epss?.olasilik, son: k.kev?.son });
  const { product: _p, date: _d, epss: _e, cvss: _c, severity: _s, ...ust } = s;
  return {
    updated: uretim, ...ust, description: k.aciklama, published: k.yayin, modified: k.guncel,
    cvss: k.cvss.map((x) => ({ score: x.puan, severity: siddet(x.puan), version: x.surum, vector: x.vektor, source: x.kaynak })),
    epss: k.epss ? { probability: k.epss.olasilik, percentile: k.epss.yuzdelik, date: k.epss.tarih } : null,
    cwe: k.cwe,
    affected: k.urunler.map((u) => ({ vendor: u.satici, product: u.urun, affected_versions: u.etkilenen, fixed_versions: u.duzeltilen })),
    packages: k.paketler.map((p) => ({ ecosystem: p.eko, name: p.ad, affected_range: p.aralik, fixed_version: p.duzeltilen })),
    distribution_fixes: (k.dagitim ?? []).map((x) => {
      const u = x.no.startsWith('USN');
      return { distribution: x.d, package: x.p, fixed_version: x.s, requires_ubuntu_pro: x.d.endsWith('(Pro)'), advisory: x.no, url: k.bildirimler.find((b) => b.no === x.no)?.url ?? null, source: u ? 'ubuntu' : 'debian', license: u ? 'CC-BY-SA-4.0' : 'CC-BY-4.0' };
    }),
    solution: k.cozum ?? null, workaround: k.gecici ?? null, required_action: k.kev?.eylem ?? null, vendor_advisory: k.uretici ?? null,
    advisories: k.bildirimler.map((b) => ({ source: KAYNAK[b.kaynak], id: b.no, title: b.baslik, date: b.tarih, url: b.url })),
    references: k.baglantilar,
  };
}

/** Sürüm sorgusu için dizin: ürün adı → o adla geçen kayıtlar. Her istek yalnızca bir kovayı okur. */
export const KOVA = 256;
export const kova = (ad: string) => { let h = 0; for (const c of ad) h = (h * 31 + c.codePointAt(0)!) >>> 0; return h % KOVA; };
/** d: adı bu kovaya düşen ürünlerin destek tarihleri; eski kovalarda yoktur. */
export type Kova = { uretim: string; u: Record<string, { k: Satir; a: UrunAralik[] }[]>; d?: DestekUrun[] };
export function kovalar(l: Ozet[], t: Surumler, uretim: string, destek: DestekUrun[] = []): Kova[] {
  // Ad kullanıcıdan gelir: "constructor" gibi adlar nesnenin kendi özelliklerine denk gelmesin.
  const o: Kova[] = Array.from({ length: KOVA }, () => ({ uretim, u: Object.create(null), d: [] }));
  for (const x of destek) for (const i of new Set([x.ad, x.no, ...x.t].map((ad) => kova(yaz(ad))))) o[i].d!.push(x);
  for (const k of l) {
    const m = new Map<string, UrunAralik[]>();
    for (const a of t[k.id] ?? []) for (const ad of urunAdlari(a)) if (ad.length > 1) m.set(ad, [...(m.get(ad) ?? []), a]);
    for (const [ad, a] of m) (o[kova(ad)].u[ad] ??= []).push({ k: satir(k), a });
  }
  return o;
}
const AGIRLIK: Record<string, number> = { now: 0, this_week: 1, plan: 2, not_urgent: 3 };
export const SONUC_SINIRI = 200;
/** Üretici desteği; ürün veya sürüm dalı bilinmiyorsa null. */
function destekBilgi(urun: string, surum: string, l: DestekUrun[], simdi: number) {
  const x = destekBak(urun, surum, l, simdi);
  if (!x) return null;
  return { branch: x.dal, end_date: x.tarih || null, ended: x.bitti, source: 'endoflife.date', url: `https://endoflife.date/${x.no}` };
}
export function sorgula(urun: string, surum: string, v: Kova, simdi = Date.now()) {
  const ad = yaz(urun);
  const l = Object.hasOwn(v.u, ad) ? v.u[ad] : [];
  const s = l.map((x) => ({ x, r: surumSonuc(surum, x.a) })).sort((p, q) => AGIRLIK[p.x.k.priority] - AGIRLIK[q.x.k.priority] || (q.x.k.cvss ?? 0) - (p.x.k.cvss ?? 0) || (p.x.k.id < q.x.k.id ? -1 : 1));
  const al = (d: string) => s.filter((y) => y.r.durum === d);
  const [e, b, h] = [al('etkileniyor'), al('belirsiz'), al('etkilenmiyor')];
  return {
    updated: v.uretim, product: urun, version: surum, product_found: l.length > 0,
    support: destekBilgi(urun, surum, v.d ?? [], simdi),
    counts: { affected: e.length, unknown: b.length, not_affected: h.length },
    affected: e.slice(0, SONUC_SINIRI).map(({ x, r }) => ({ ...x.k, first_unaffected_version: r.duzeltilen ?? null })),
    unknown: b.slice(0, SONUC_SINIRI).map(({ x }) => x.k),
    truncated: e.length > SONUC_SINIRI || b.length > SONUC_SINIRI,
    note: l.length
      ? 'Only flaws from the last 14 days, plus exploited ones from the last 45 days, are checked. Backported distribution patches are not taken into account. An empty list does not mean you are safe.'
      : 'No recent record uses this exact product name. Use the product name as written in CVE records (e.g. "OpenSSH", "Linux"). This does not mean you are safe.',
  };
}

/** Sunucu kodu çalışmadan verilen dosyalar: ad → içerik. */
export function dosyalar(akis: Akis) {
  const hepsi = akis.kayitlar.map(satir);
  const acil = hepsi.filter((k) => k.priority === 'now' || k.priority === 'this_week');
  const gun = (n: number) => new Date(Date.parse(akis.uretim) + n * 864e5).toISOString().slice(0, 10);
  const say = (p: string) => hepsi.filter((k) => k.priority === p).length;
  const liste = (items: Satir[]) => ({ updated: akis.uretim, count: items.length, items });
  return {
    'index.json': {
      name: 'Yama Vakti API', version: 1, updated: akis.uretim, documentation: { tr: `${SITE}/api`, en: `${SITE}/api-en` }, terms: `${SITE}/terms-en`,
      endpoints: { summary: `${SITE}/api/v1/summary.json`, urgent: `${SITE}/api/v1/urgent.json`, vulnerabilities: `${SITE}/api/v1/vulnerabilities.json`, cve: `${SITE}/api/v1/cve/{id}`, check: `${SITE}/api/v1/check?product={product}&version={version}` },
      notice: 'Compiled automatically; may be incomplete, late or wrong. Check the original source before acting. This product uses the NVD API but is not endorsed or certified by the NVD. Ubuntu data: Canonical Ltd., CC BY-SA 4.0; Debian data: via OSV.dev, CC BY 4.0.',
      sources: akis.kaynaklar.map((k) => ({ id: KAYNAK[k.id], url: KAYNAK_ADRES[k.id], ok: k.durum === 'tamam', last_success: k.son })),
    },
    'summary.json': {
      updated: akis.uretim, total: hepsi.length, now: say('now'), this_week: say('this_week'), plan: say('plan'), not_urgent: say('not_urgent'),
      critical: hepsi.filter((k) => k.severity === 'critical').length, exploited: hepsi.filter((k) => k.exploited).length,
      new_now_24h: hepsi.filter((k) => k.priority === 'now' && k.date >= gun(-1)).length,
      cisa_due_7_days: hepsi.filter((k) => k.cisa_due_date && k.cisa_due_date >= gun(0) && k.cisa_due_date <= gun(7)).length,
      sources_failing: akis.kaynaklar.filter((k) => k.durum === 'hata').length,
    },
    'urgent.json': liste(acil),
    'vulnerabilities.json': liste(hepsi),
  };
}
