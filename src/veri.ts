import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { PaketTablo } from './dagitim';
import type { DestekUrun } from './destek';
import type { Izleme, Tablolar } from './hukum';
import type { Surumler } from './surum';
import { dilim, type Akis, type Bildirim, type Dizin, type Kayit, type Zararli } from './tur';

/** Toplayıcının yazdığı statik dosyalar. Uygulama veriyi yalnızca buradan alır; kaynak sitelere kendisi bağlanmaz. */
export const VERI_URL = process.env.EXPO_PUBLIC_VERI_URL ?? 'https://yamavakti.com/veri';
const SAKLA = 'yamavakti.akis.v1';

export async function dosya<T>(ad: string): Promise<T> {
  const k = new AbortController();
  const z = setTimeout(() => k.abort(), 20_000);
  try {
    const r = await fetch(`${VERI_URL}/${ad}`, { signal: k.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(z);
  }
}
export const akisGetir = async () => {
  const a = await dosya<Akis>('akis.json');
  if (a.surum !== 1 || !Array.isArray(a.kayitlar)) throw new Error('biçim');
  return a;
};
export async function ayrintiGetir(id: string) {
  const d = await dosya<Record<string, Kayit>>(`ayrinti/${dilim(id)}.json`);
  if (!d[id]) throw new Error('yok');
  return d[id];
}
export const bildirimGetir = () => dosya<Bildirim[]>('bildirimler.json');
/** Bütün aralıklar tek dosyadır: hangi ürünün sorulduğu indirilen dosyadan anlaşılmaz. */
export const surumGetir = () => dosya<Surumler>('surumler.json');
/** Debian ve Ubuntu paketlerinin düzeltilen sürümleri; o da tek dosyadır. */
export const paketGetir = () => dosya<PaketTablo>('paketler.json');
export const zararliGetir = () => dosya<Zararli>('zararli.json');
export const destekGetir = () => dosya<DestekUrun[]>('destek.json');
export const dizinGetir = () => dosya<Dizin>('dizin.json');

/** Akış önce telefondaki son hâliyle açılır, sonra yenilenir. İnternet yoksa eldeki veri kalır. */
export function useAkis() {
  const [akis, setAkis] = useState<Akis | null>(null);
  const [durum, setDurum] = useState<'aliniyor' | 'tamam' | 'hata'>('aliniyor');
  const son = useRef(0);
  const yenile = useCallback(async () => {
    setDurum('aliniyor');
    try {
      const a = await akisGetir();
      son.current = Date.now();
      setAkis(a);
      setDurum('tamam');
      // Android'de tek kayıt 2 MB'ı geçemez; telefonda en öncelikli 2000 kayıt saklanır.
      AsyncStorage.setItem(SAKLA, JSON.stringify({ ...a, kayitlar: a.kayitlar.slice(0, 2000) })).catch(() => {});
    } catch {
      setDurum('hata');
    }
  }, []);
  useEffect(() => {
    AsyncStorage.getItem(SAKLA)
      .then((r) => r && setAkis((a) => a ?? (JSON.parse(r) as Akis)))
      .catch(() => {})
      .finally(yenile);
    const sub = AppState.addEventListener('change', (d) => d === 'active' && Date.now() - son.current > 5 * 60_000 && yenile());
    // Açık bırakılan sayfa da yenilensin; veri 15 dakikada bir değişir.
    const z = setInterval(() => AppState.currentState === 'active' && Date.now() - son.current > 5 * 60_000 && yenile(), 60_000);
    return () => {
      sub.remove();
      clearInterval(z);
    };
  }, [yenile]);
  return { akis, durum, yenile };
}
/** Bir ekran açılınca indirilen dosya. */
export function useDosya<T>(getir: () => Promise<T>, anahtar: string) {
  const [d, setD] = useState<{ veri: T | null; hata: boolean }>({ veri: null, hata: false });
  const [n, setN] = useState(0);
  useEffect(() => {
    let acik = true;
    setD({ veri: null, hata: false });
    getir().then((veri) => acik && setD({ veri, hata: false }), () => acik && setD({ veri: null, hata: true }));
    return () => {
      acik = false;
    };
  }, [anahtar, n]);
  return { ...d, yeniden: () => setN((x) => x + 1) };
}
/** İzlenen ürünlere göre gereken tablolar; sürüm yazılmadıysa hiçbiri indirilmez. */
export function useTablolar(l: Izleme[]): Tablolar {
  const s = l.some((x) => x.surum);
  const p = l.some((x) => x.dagitim);
  const { veri: surum } = useDosya<Surumler | null>(() => (s ? surumGetir() : Promise.resolve(null)), `surum-${s}`);
  const { veri: paket } = useDosya<PaketTablo | null>(() => (p ? paketGetir() : Promise.resolve(null)), `paket-${p}`);
  return useMemo(() => ({ surum, paket }), [surum, paket]);
}
