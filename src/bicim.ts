import type { Lang } from './i18n';

/* Intl yerine elle yazıldı: her telefonda aynı görünür ve gün, saat dilimiyle kaymaz. */
const AY = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export const kisaTarih = (t: string, dil: Lang) => {
  const [y, a, g] = t.slice(0, 10).split('-').map(Number);
  return y ? `${g} ${AY[dil][a - 1]} ${y}` : '';
};
/** Telefonun saat diliminde gün ve saat. */
export const saatli = (iso: string, dil: Lang) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getDate()} ${AY[dil][d.getMonth()]} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const onda = (n: number, dil: Lang) => (dil === 'tr' ? n.toFixed(1).replace('.', ',') : n.toFixed(1));
export const yuzde = (o: number, dil: Lang) => {
  const n = o * 100;
  const s = n > 0 && n < 0.1 ? (dil === 'tr' ? '0,1’den az' : 'under 0.1') : n < 10 ? onda(n, dil) : String(Math.round(n));
  return dil === 'tr' ? `%${s}` : `${s}%`;
};
