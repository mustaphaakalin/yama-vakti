const VARLIK: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', uuml: 'ü', Uuml: 'Ü', ouml: 'ö', Ouml: 'Ö', ccedil: 'ç', Ccedil: 'Ç' };
/** HTML'i düz yazıya çevirir. Uygulama kaynaktan gelen hiçbir şeyi HTML olarak çizmez. */
export const duz = (h: string) =>
  h
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(br|\/p|\/li|\/tr|\/h\d)[^>]*>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(x?)([\da-f]+);/gi, (_, x, n) => {
      const k = parseInt(n, x ? 16 : 10);
      return k > 0 && k <= 0x10ffff ? String.fromCodePoint(k) : '';
    })
    .replace(/&(\w+);/g, (t, a) => VARLIK[a] ?? t)
    .replace(/[ \t\r\u00a0]+/g, ' ')
    .replace(/ ?\n[\n ]*/g, '\n')
    .trim();
export const kes = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
export const cveBul = (s: string) => [...new Set((s.match(/CVE-\d{4}-\d{4,}/gi) ?? []).map((x) => x.toUpperCase()))];
/** Yalnızca http(s) bağlantı geçer; javascript: ve benzeri şemalar atılır. */
export const guvenliUrl = (u: unknown): u is string => {
  if (typeof u !== 'string' || u.length > 600) return false;
  try {
    return ['http:', 'https:'].includes(new URL(u).protocol);
  } catch {
    return false;
  }
};
export const iso = (s: string | undefined | null) => {
  if (!s) return '';
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) || !/T/.test(s) ? s : `${s}Z`);
  return Number.isNaN(t) ? '' : new Date(t).toISOString();
};
