import type { Kayit, Neden, Seviye } from './tur';

/** Birden çok puan varsa en yükseği esas alınır: kaynaklar ayrışınca temkinli olan seçilir. */
export const enYuksek = (k: Pick<Kayit, 'cvss'>) => k.cvss.reduce<Kayit['cvss'][number] | undefined>((a, b) => (!a || b.puan > a.puan ? b : a), undefined);

/**
 * Öncelik kuralları. Tek bir gizli puan yoktur: her seviye, uygulamada gösterilen gerekçelerden doğar.
 *  hemen  : istismar edildiği bir kaynakça doğrulanmış (CISA KEV, EUVD veya CISA SSVC "active")
 *  hafta  : istismar ihtimali yüksek (EPSS %50+), ya da PoC var ve açık ya kritik (CVSS 9+) ya da otomatikleşip tam ele geçirme sağlıyor
 *  planla : CVSS 7+, EPSS %10+ veya SGB bildirimi
 * PoC'si olmayan kritik puan "hafta"ya alınmaz: 14 günlük gerçek veride liste 865 kayda çıkıyordu, kurala PoC eklenince beşte birine indi.
 *  izle   : gerisi. Hiç puanı olmayan kayıt "düşük" sayılmaz, "puanYok" diye işaretlenir.
 */
export function oncelikBul(k: Omit<Kayit, 'oncelik' | 'nedenler' | 'roller'>): { oncelik: Seviye; nedenler: Neden[] } {
  const puan = enYuksek(k)?.puan;
  const epss = k.epss?.olasilik ?? 0;
  const poc = k.ssvc?.istismar === 'poc';
  const oto = k.ssvc?.otomatik === 'yes';

  const hemen: Neden[] = [];
  if (k.kev) hemen.push('kev');
  if (k.euvd?.istismar) hemen.push('euvd');
  if (k.ssvc?.istismar === 'active') hemen.push('ssvc');
  if (k.kev?.fidye) hemen.push('fidye');

  const hafta: Neden[] = [];
  if (epss >= 0.5) hafta.push('epss50');
  if (puan !== undefined && puan >= 9 && poc) hafta.push('kritikPoc');
  else if (poc && oto && k.ssvc?.etki === 'total') hafta.push('pocOtomatik');

  const planla: Neden[] = [];
  if (epss >= 0.1 && epss < 0.5) planla.push('epss10');
  if (puan !== undefined && puan >= 9 && oto && !hafta.length) planla.push('kritikOtomatik');
  else if (puan !== undefined && puan >= 7) planla.push('cvss7');
  if (k.bildirimler.some((b) => b.kaynak === 'sgb')) planla.push('sgb');

  const nedenler = [...hemen, ...hafta, ...planla];
  if (hemen.length) return { oncelik: 'hemen', nedenler };
  if (hafta.length) return { oncelik: 'hafta', nedenler };
  if (planla.length) return { oncelik: 'planla', nedenler };
  return { oncelik: 'izle', nedenler: [puan === undefined && !k.epss ? 'puanYok' : 'dusuk'] };
}
