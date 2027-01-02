import { useFonts } from 'expo-font';
import { useLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Platform, useColorScheme, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { STRINGS } from './src/i18n';
import { Kayit } from './src/Kayit';
import { BildirimScreen, Home, ILK_SEC, IzleScreen, KaynakScreen, OzetScreen, RolScreen, SettingsScreen, SonScreen } from './src/Screens';
import { Oneri } from './src/Oneri';
import { TaramaScreen } from './src/Tarama';
import { useStore } from './src/store';
import { dark, duzen, light, Theme } from './src/ui';
import { bildirimDinle, gorulduYaz, uyariKur } from './src/uyari';
import { useAkis } from './src/veri';

type Route = 'home' | 'kayit' | 'son' | 'bildirim' | 'izle' | 'rol' | 'settings' | 'kaynak' | 'ozet' | 'oneri' | 'tarama';
type Yer = { r: Route; id?: string };
/** Telegram'daki yamavakti.com/#CVE-... bağlantısı kaydı doğrudan açar. */
const adresteki = () => (Platform.OS === 'web' ? (/^#((?:CVE-\d{4}-\d{4,}|GHSA-[\w-]{14}))$/i.exec(window.location.hash)?.[1] ?? null) : null);

function Main() {
  const [fontsLoaded, fontError] = useFonts({
    Readex400: require('@expo-google-fonts/readex-pro/400Regular/ReadexPro_400Regular.ttf'),
    Readex500: require('@expo-google-fonts/readex-pro/500Medium/ReadexPro_500Medium.ttf'),
    Readex600: require('@expo-google-fonts/readex-pro/600SemiBold/ReadexPro_600SemiBold.ttf'),
  });
  // Telefonun birinci dili Türkçe ise Türkçe, değilse İngilizce
  const store = useStore(useLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en');
  const { ready } = store;
  const t = STRINGS[store.lang];
  const { rol, settings } = store.state;
  const { akis, durum, yenile } = useAkis();
  const [yol, setYol] = useState<Yer[]>([{ r: 'home' }]);
  const [sec, setSec] = useState(ILK_SEC);
  const [istenen, setIstenen] = useState(adresteki);
  const [uyariRed, setUyariRed] = useState(false);
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const scheme = useColorScheme();
  const isDark = settings.theme === 'dark' || (settings.theme === 'auto' && scheme === 'dark');
  const c = isDark ? dark : light;
  const w = win.width - insets.left - insets.right;
  const value = useMemo(() => ({ c, t, d: { ...duzen(w, insets.bottom), cift: false } }), [c, t, w, insets.bottom]);

  const git = (r: Route, id?: string) => setYol((y) => [...y, { r, id }]);
  const geri = () => setYol((y) => (y.length > 1 ? y.slice(0, -1) : y));
  const onAc = (id: string) => git('kayit', id);

  useEffect(() => {
    if (akis) gorulduYaz(akis);
  }, [akis]);
  useEffect(() => {
    if (!ready) return;
    const acik = settings.uyari !== 'kapali';
    uyariKur(acik, t.channel).then((izin) => setUyariRed(acik && !izin), () => {});
  }, [ready, settings.uyari, t]);
  // Sekme başlığı ve ekran okuyucunun dili, seçilen dile uyar.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.title = t.app;
    document.documentElement.lang = store.lang;
  }, [t, store.lang]);
  useEffect(() => bildirimDinle(onAc), []);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const f = () => setIstenen(adresteki());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    if (!istenen || !rol || durum !== 'tamam' || !akis) return;
    const k = akis.kayitlar.find((x) => x.id.toUpperCase() === istenen.toUpperCase());
    if (k) setYol([{ r: 'home' }, { r: 'kayit', id: k.id }]);
    else {
      setSec((o) => ({ ...o, q: istenen }));
      setYol([{ r: 'home' }]);
    }
    setIstenen(null);
    window.history.replaceState(null, '', window.location.pathname);
  }, [istenen, rol, durum, akis]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (yol.length < 2) return false;
      geri();
      return true;
    });
    return () => sub.remove();
  }, [yol]);

  if ((!fontsLoaded && !fontError) || !ready) return <View style={{ flex: 1, backgroundColor: light.band }} />;

  const { r, id } = yol[yol.length - 1];
  const o = r === 'kayit' ? akis?.kayitlar.find((k) => k.id === id) : undefined;
  const evde = !!rol && (r === 'home' || (r === 'kayit' && !o));
  const alan = rol ?? 'hepsi';
  return (
    <Theme.Provider value={value}>
      <StatusBar style={evde || isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: evde ? c.band : c.ground, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
        {!rol ? (
          <RolScreen store={store} onDone={() => setYol([{ r: 'home' }])} />
        ) : r === 'kayit' && o ? (
          <Kayit key={o.id} o={o} store={store} onBack={geri} />
        ) : r === 'son' ? (
          <SonScreen isler={store.state.isler} akis={akis} rol={alan} dil={store.lang} onBack={geri} onAc={onAc} />
        ) : r === 'oneri' ? (
          <Oneri onBack={geri} />
        ) : r === 'ozet' ? (
          <OzetScreen isler={store.state.isler} akis={akis} rol={alan} dil={store.lang} onBack={geri} onAc={onAc} />
        ) : r === 'bildirim' ? (
          <BildirimScreen akis={akis} dil={store.lang} onBack={geri} onAc={onAc} />
        ) : r === 'izle' ? (
          <IzleScreen store={store} akis={akis} uyariRed={uyariRed} onBack={geri} onAc={onAc} onTara={() => git('tarama')} />
        ) : r === 'tarama' ? (
          <TaramaScreen store={store} akis={akis} onBack={geri} onAc={onAc} />
        ) : r === 'rol' ? (
          <RolScreen store={store} onBack={geri} onDone={geri} />
        ) : r === 'settings' ? (
          <SettingsScreen store={store} akis={akis} uyariRed={uyariRed} onBack={geri} onRol={() => git('rol')} onKaynak={() => git('kaynak')} onOneri={() => git('oneri')} />
        ) : r === 'kaynak' ? (
          <KaynakScreen akis={akis} dil={store.lang} onBack={geri} />
        ) : (
          <Home store={store} akis={akis} durum={durum} yenile={yenile} w={w} sec={sec} setSec={setSec} git={git} onAc={onAc} />
        )}
      </View>
    </Theme.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}
