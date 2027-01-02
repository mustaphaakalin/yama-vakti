import { SIDDETLER, type Dizin, type KaynakId, type Ozet, type Rol, type Seviye, type Siddet } from './tur';

const kucuk = (s: string) => s.toLocaleLowerCase('en').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
/** Başka adların başında çok geçen kısa adlar: bunlar tam kelime aranır ki "java" JavaScript'i, "git" Gitea'yı getirmesin. */
const TAM = new Set(['java', 'node', 'git', 'go', 'php', 'react', 'docker', 'ruby', 'rust', 'perl']);
const sade = (x: string) => kucuk(x).replace(/\.js(?![\p{L}\d])/gu, 'js');
/** İzlenen ad, kelime başında aranır: "forti" FortiGate'i bulur, "nas" nasa'yı bulur ama "dynasty"yi bulmaz. "Node.js" ile "nodejs" aynıdır. */
export function eslesir(ad: string, yazi: string): boolean {
  const y = sade(yazi);
  const a = sade(ad.trim());
  if (a.length < 2) return false;
  const bitti = (i: number) => !TAM.has(a) || !/^\p{L}/u.test(y.slice(i).replace(/^js(?!\p{L})/u, ''));
  for (let i = y.indexOf(a); i >= 0; i = y.indexOf(a, i + 1)) if ((i === 0 || !/[\p{L}\d]/u.test(y[i - 1])) && bitti(i + a.length)) return true;
  return false;
}
/** Alanı belirlenemeyen kayıt yalnız "Tümü"nde durur; saldırılarda kullanılıyorsa her alanda görünür ki gözden kaçmasın. */
export const roleUyar = (k: Ozet, rol: Rol | 'hepsi') => rol === 'hepsi' || k.roller.includes(rol) || (!k.roller.length && k.oncelik === 'hemen');
export const ara = (l: Ozet[], q: string) => {
  const s = kucuk(q).split(/\s+/).filter(Boolean);
  return l.filter((k) => {
    const y = kucuk(`${k.id} ${k.urun} ${k.baslik}`);
    return s.every((x) => y.includes(x));
  });
};
/** Akışta olmayan, yalnızca dizinde duran eşleşmeler. */
export const dizinAra = (d: Dizin, akis: Ozet[], uyar: (id: string, yazi: string) => boolean) => {
  const var_ = new Set(akis.map((k) => k.id));
  return d.filter((x) => !var_.has(x[0]) && uyar(x[0], `${x[0]} ${x[1]}`));
};
export const izlenenler = (l: Ozet[], adlar: string[]) => l.filter((k) => adlar.some((a) => eslesir(a, `${k.urun} | ${k.baslik}`)));

const GUN = 864e5;
export const gunFarki = (tarih: string, simdi: number) => {
  const d = new Date(simdi);
  return Math.round((Date.parse(`${tarih}T00:00:00Z`) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / GUN);
};
/** Bugün ve sonrası, en yakın gün başta. */
export function sonTarihler(l: Ozet[], simdi: number): { tarih: string; gun: number; kayitlar: Ozet[] }[] {
  const m = new Map<string, Ozet[]>();
  for (const k of l) if (k.son && gunFarki(k.son, simdi) >= 0) m.set(k.son, [...(m.get(k.son) ?? []), k]);
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([tarih, kayitlar]) => ({ tarih, gun: gunFarki(tarih, simdi), kayitlar }));
}

export const siddetPuan = (p: number): Exclude<Siddet, 'puansiz'> => (p >= 9 ? 'kritik' : p >= 7 ? 'yuksek' : p >= 4 ? 'orta' : 'dusuk');
/** Puanı henüz yokken saldırılarda kullanılan kayıt en alta düşmesin diye kritiklerle birlikte durur. */
export const siddet = (k: Ozet): Siddet =>
  k.cvss === undefined ? (k.oncelik === 'hemen' ? 'kritik' : 'puansiz') : siddetPuan(k.cvss);

/** Bildirim eşiği. Saldırılarda kullanılan açık eşikten bağımsız haber verilir. */
export type Esik = 'hepsi' | 'yuksek' | 'kritik';
export const esikte = (k: Ozet, e: Esik) => {
  const x = siddet(k);
  return e === 'hepsi' || k.oncelik === 'hemen' || x === 'kritik' || (e === 'yuksek' && x === 'yuksek');
};

export const SITE = 'https://yamavakti.com';
/** Kaydın sitede kendi sayfası var mı (toplayici/sayfa.ts); paylaşırken de o adres verilir. */
export const sayfaliMi = (k: { id: string; oncelik: Seviye; kaynaklar: KaynakId[] }) => k.id.startsWith('CVE-') && (k.oncelik === 'hemen' || k.oncelik === 'hafta' || k.kaynaklar.includes('sgb'));

export type Grup = { tarih: string; adet: number; siddetler: { siddet: Siddet; kayitlar: Ozet[] }[] };
const AGIRLIK = { hemen: 0, hafta: 1, planla: 2, izle: 3 };
/**
 * En yeni gün üstte; gün içinde kritik, yüksek, orta, düşük. Aynı şiddette istismar edilenler, sonra puanı yüksek olanlar önde.
 * Türkçede SGB'nin bildirdikleri aynı öncelikteki öbür kayıtların önüne geçer; yoksa "daha fazla" düğmesinin altında kalıyorlar.
 */
export function gunlere(l: Ozet[], sgbOnde = false): Grup[] {
  const sgb = (k: Ozet) => (sgbOnde && k.kaynaklar.includes('sgb') ? 0 : 1);
  const m = new Map<string, Ozet[]>();
  for (const k of l) (m.get(k.tarih) ?? m.set(k.tarih, []).get(k.tarih)!).push(k);
  return [...m]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([tarih, k]) => ({
      tarih,
      adet: k.length,
      siddetler: SIDDETLER.map((s) => ({
        siddet: s,
        kayitlar: k.filter((x) => siddet(x) === s).sort((a, b) => AGIRLIK[a.oncelik] - AGIRLIK[b.oncelik] || sgb(a) - sgb(b) || (b.cvss ?? 0) - (a.cvss ?? 0)),
      })).filter((x) => x.kayitlar.length),
    }));
}
