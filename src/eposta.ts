export const EPOSTA = 'mustafaakalin123@gmail.com';

/** Konu her iki dilde de "Yama Vakti" içerir; gelen kutusundaki süzgeç buna göre etiketler. */
export const epostaBaglantisi = (konu: string, metin: string, ek: string[]) =>
  `mailto:${EPOSTA}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(`${metin.trim()}\n\n---\n${ek.filter(Boolean).join('\n')}`)}`;
