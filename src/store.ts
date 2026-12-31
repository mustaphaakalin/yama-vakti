import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from './i18n';
import type { Rol } from './tur';

export type Settings = {
  /** Arka planda denetlenip haber verilecekler. */
  uyari: 'kapali' | 'izlenen' | 'hemen';
  theme: 'auto' | 'light' | 'dark';
  /** auto: telefonun dili (Türkçe değilse İngilizce). */
  lang: 'auto' | Lang;
};
export type State = { rol: Rol | 'hepsi' | null; izlenen: string[]; /** İzlenen ada göre kullanılan sürüm; anahtar küçük harflidir. */ surumler: Record<string, string>; settings: Settings };

export const KEY = 'yamavakti.v1';
export const initial: State = { rol: null, izlenen: [], surumler: {}, settings: { uyari: 'kapali', theme: 'auto', lang: 'auto' } };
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
  const izle = useCallback((ad: string, on: boolean, surum?: string) => {
    const a = ad.trim().slice(0, 60);
    const ayni = (x: string) => x.toLocaleLowerCase('en') === a.toLocaleLowerCase('en');
    if (a.length < 2) return;
    setState((s) => {
      const surumler = { ...s.surumler };
      const k = a.toLocaleLowerCase('en');
      if (!on) delete surumler[k];
      else if (surum?.trim()) surumler[k] = surum.trim().slice(0, 40);
      return { ...s, surumler, izlenen: on ? (s.izlenen.some(ayni) ? s.izlenen : [...s.izlenen, a]) : s.izlenen.filter((x) => !ayni(x)) };
    });
  }, []);
  const setSetting = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setState((s) => ({ ...s, settings: { ...s.settings, [key]: value } }));
  }, []);
  const lang: Lang = state.settings.lang === 'auto' ? deviceLang : state.settings.lang;
  return { state, ready, lang, setRol, izle, setSetting };
}
export type Store = ReturnType<typeof useStore>;
