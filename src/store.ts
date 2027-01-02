import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Izleme } from './hukum';
import type { Lang } from './i18n';
import type { Esik } from './suz';
import type { Rol } from './tur';

export type Settings = {
  /** Arka planda denetlenip haber verilecekler. */
  uyari: 'kapali' | 'izlenen' | 'hemen';
  /** İzlenen ürünlerde hangi puandan sonra haber verileceği. */
  esik: Esik;
  theme: 'auto' | 'light' | 'dark';
  /** auto: telefonun dili (Türkçe değilse İngilizce). */
  lang: 'auto' | Lang;
};
export type Is = 'yapildi' | 'etkilemez';
export type Isler = Record<string, { is: Is; tarih: string }>;
export type State = { rol: Rol | 'hepsi' | null; izlenen: string[]; /** İzlenen ada göre kullanılan sürüm; anahtar küçük harflidir. */ surumler: Record<string, string>; /** Sürümü dağıtım paketinin sürümü olan izlemeler: ad → "ubuntu-24.04". */ dagitimlar: Record<string, string>; /** İnternete açık diye işaretlenenler. */ acik: Record<string, 1>; /** Kullanıcının "yamaladım" veya "bizi etkilemiyor" dediği kayıtlar. */ isler: Isler; /** Ana sayfadaki "ürünlerini ekle" kartı kapatıldı. */ kartKapali?: 1; settings: Settings };

export const KEY = 'yamavakti.v1';
export const initial: State = { rol: null, izlenen: [], surumler: {}, dagitimlar: {}, acik: {}, isler: {}, settings: { uyari: 'kapali', esik: 'hepsi', theme: 'auto', lang: 'auto' } };
export const anahtar = (ad: string) => ad.trim().toLocaleLowerCase('en');
export const izlemeler = (s: Pick<State, 'izlenen' | 'surumler' | 'dagitimlar' | 'acik'>): Izleme[] => s.izlenen.map((ad) => {
  const k = anahtar(ad);
  return { ad, ...(s.surumler[k] ? { surum: s.surumler[k] } : {}), ...(s.surumler[k] && s.dagitimlar[k] ? { dagitim: s.dagitimlar[k] } : {}), ...(s.acik[k] ? { acik: true } : {}) };
});
/** Uygulama kapalıyken çalışan arka plan görevi de ayarları buradan okur. */
export const durumOku = async (): Promise<State> => {
  const raw = await AsyncStorage.getItem(KEY);
  const s = raw ? (JSON.parse(raw) as Partial<State>) : {};
  return { ...initial, ...s, settings: { ...initial.settings, ...s.settings } };
};

export function useStore(deviceLang: Lang) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    durumOku()
      .then(setState)
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);
  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const setRol = useCallback((rol: Rol | 'hepsi') => setState((s) => ({ ...s, rol })), []);
  const izle = useCallback((ad: string, on: boolean, surum?: string, dagitim?: string) => {
    const a = ad.trim().slice(0, 60);
    const k = anahtar(a);
    if (a.length < 2) return;
    setState((s) => {
      const [surumler, dagitimlar, acik] = [{ ...s.surumler }, { ...s.dagitimlar }, { ...s.acik }];
      if (!on) {
        delete surumler[k];
        delete dagitimlar[k];
        delete acik[k];
      } else if (surum?.trim()) {
        surumler[k] = surum.trim().slice(0, 80);
        if (dagitim) dagitimlar[k] = dagitim;
        else delete dagitimlar[k];
      }
      return { ...s, surumler, dagitimlar, acik, izlenen: on ? (s.izlenen.some((x) => anahtar(x) === k) ? s.izlenen : [...s.izlenen, a]) : s.izlenen.filter((x) => anahtar(x) !== k) };
    });
  }, []);
  /** Hazır paket: eksikleri ekler. Hepsi varsa geri alır; sürümü yazılmış veya internete açık işaretlenmiş ürüne dokunmaz. */
  const paketYap = useCallback((adlar: string[]) => setState((s) => {
    const k = new Set(s.izlenen.map(anahtar));
    const eksik = adlar.filter((x) => !k.has(anahtar(x)));
    if (eksik.length) return { ...s, izlenen: [...s.izlenen, ...eksik] };
    const sil = new Set(adlar.map(anahtar).filter((x) => !s.surumler[x] && !s.acik[x]));
    return { ...s, izlenen: s.izlenen.filter((x) => !sil.has(anahtar(x))) };
  }), []);
  const kartKapat = useCallback(() => setState((s) => ({ ...s, kartKapali: 1 as const })), []);
  const acikYap = useCallback((ad: string, on: boolean) => setState((s) => {
    const acik = { ...s.acik };
    if (on) acik[anahtar(ad)] = 1;
    else delete acik[anahtar(ad)];
    return { ...s, acik };
  }), []);
  /** Aynı işarete ikinci kez basmak kaldırır. Listeden çoktan düşmüş altı aylık işaretler temizlenir. */
  const isaretle = useCallback((id: string, is: Is) => setState((s) => {
    const sinir = new Date(Date.now() - 180 * 864e5).toISOString();
    const isler = Object.fromEntries(Object.entries(s.isler).filter(([k, v]) => k !== id && v.tarih > sinir));
    if (s.isler[id]?.is !== is) isler[id] = { is, tarih: new Date().toISOString() };
    return { ...s, isler };
  }), []);
  const setSetting = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setState((s) => ({ ...s, settings: { ...s.settings, [key]: value } }));
  }, []);
  const lang: Lang = state.settings.lang === 'auto' ? deviceLang : state.settings.lang;
  return { state, ready, lang, setRol, izle, paketYap, kartKapat, acikYap, isaretle, setSetting };
}
export type Store = ReturnType<typeof useStore>;
