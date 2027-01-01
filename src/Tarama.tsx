import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { saatli } from './bicim';
import { ac, cveAdres } from './Screens';
import { izlemeler, type Store } from './store';
import { taramaEkle, taramaOku, taramaYap, taramaYaz, type Bulgu, type Tarama } from './gecmis';
import type { Akis } from './tur';
import { Btn, Head, icerik, Ok, seviyeRengi, T, useTheme } from './ui';
import { dizinGetir, paketGetir, surumGetir } from './veri';

/** İzlediklerim'deki sürümleri bütün listeyle karşılaştırır, sonucu saklar ve öncekiyle farkını gösterir. */
export function TaramaScreen({ store, akis, onBack, onAc }: { store: Store; akis: Akis | null; onBack: () => void; onAc: (id: string) => void }) {
  const { c, t, d } = useTheme();
  const dil = store.lang;
  const [l, setL] = useState<Tarama[] | null>(null);
  const [durum, setDurum] = useState<'' | 'suruyor' | 'hata'>('');
  const [acik, setAcik] = useState<string | null>(null);
  const [sor, setSor] = useState(false);
  useEffect(() => { taramaOku().then(setL); }, []);
  const izleme = izlemeler(store.state).filter((x) => x.surum);
  const akista = new Set(akis?.kayitlar.map((k) => k.id));
  const tara = async () => {
    if (!akis || !l) return;
    setDurum('suruyor');
    try {
      // Tablolardan biri gelmezse tarama yapılmaz: eksik veriyle çıkan "etkilenmiyor" yanıltırdı.
      const [dizin, surum, paket] = await Promise.all([dizinGetir(), surumGetir(), izleme.some((x) => x.dagitim) ? paketGetir() : Promise.resolve(null)]);
      const y = taramaYap({ akis: akis.kayitlar, dizin, uretim: akis.uretim, izleme, isler: store.state.isler, tablo: { surum, paket }, simdi: new Date().toISOString(), onceki: l[0] });
      const s = taramaEkle(l, y);
      await taramaYaz(s);
      setL(s);
      setAcik(y.t);
      setDurum('');
    } catch {
      setDurum('hata');
    }
  };
  const soft = (x: string) => <T size={14} color={c.soft}>{x}</T>;
  const kayit = (id: string, urun: string, not_: string, renk?: string) => (
    <Pressable key={id} accessibilityRole="button" onPress={() => (akista.has(id) ? onAc(id) : ac(cveAdres(id)))} style={({ pressed }) => ({ paddingVertical: 9, opacity: pressed ? 0.6 : 1 })}>
      <T size={16} w="medium">{urun}</T>
      <T size={14} color={renk ?? c.soft}>{id}  ·  {not_}</T>
    </Pressable>
  );
  const baslik = (x: string) => <T size={16} w="bold" accessibilityRole="header" style={{ marginTop: 16 }}>{x}</T>;
  return (
    <ScrollView testID="tarama" style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.scanTitle} onBack={onBack} />
      <View style={{ paddingHorizontal: 20 }}>
        <T color={c.soft}>{t.scanHelp}</T>
        {izleme.length ? (
          <Btn label={durum === 'suruyor' ? t.scanning : t.scanNow} bg={c.accent} color={c.ground} onPress={() => { if (durum !== 'suruyor') tara(); }} style={{ marginTop: 14 }} />
        ) : (
          <T w="medium" style={{ marginTop: 14 }}>{t.scanNoVersion}</T>
        )}
        {durum === 'hata' ? <T size={15} w="medium" color={c.hemen} style={{ marginTop: 10 }}>{t.failed}</T> : null}
        {l?.map((x) => {
          const ac_ = acik === x.t;
          const seviye = new Map<string, Bulgu>(x.e.map((z) => [z[0], z]));
          const yeni = (x.y ?? []).map((id) => seviye.get(id)).filter((z): z is Bulgu => !!z);
          const yeniler = new Set(x.y ?? []);
          const suren = x.e.filter((z) => !yeniler.has(z[0]));
          const surenN = x.n - (x.y?.length ?? 0);
          const sinir = (n: number) => (n > 60 ? <View style={{ marginTop: 6 }}>{soft(t.weekMore(n - 60))}</View> : null);
          return (
            <View key={x.t} style={{ marginTop: 14, borderRadius: 18, backgroundColor: c.field, paddingHorizontal: 16, paddingVertical: 14 }}>
              <Pressable accessibilityRole="button" aria-expanded={ac_} onPress={() => setAcik(ac_ ? null : x.t)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <T size={18} w="medium">{saatli(x.t, dil)}</T>
                  <T size={15}>{t.scanSum(x.n, x.b, x.h)}</T>
                  {soft(x.y ? t.scanDiff(x.y.length, x.k.length) : t.scanFirst)}
                </View>
                <Ok acik={ac_} color={c.soft} />
              </Pressable>
              {ac_ ? (
                <View>
                  <View style={{ marginTop: 10 }}>{soft(t.scanProducts(x.u.join(', ')))}</View>
                  {x.y?.length ? baslik(t.scanNew(x.y.length)) : null}
                  {yeni.slice(0, 60).map((z) => kayit(z[0], z[1], t.seviye[z[2]], seviyeRengi(c, z[2])))}
                  {sinir(x.y?.length ?? 0)}
                  {x.k.length ? baslik(t.scanGone(x.k.length)) : null}
                  {x.k.slice(0, 60).map((z) => kayit(z[0], z[1], t.scanWhy[z[2]]))}
                  {sinir(x.k.length)}
                  {surenN ? baslik(x.y ? t.scanSame(surenN) : t.scanAffected(surenN)) : null}
                  {suren.slice(0, 60).map((z) => kayit(z[0], z[1], t.seviye[z[2]], seviyeRengi(c, z[2])))}
                  {sinir(surenN)}
                  {!x.n && !x.k.length ? <T style={{ marginTop: 12 }}>{t.scanNone}</T> : null}
                </View>
              ) : null}
            </View>
          );
        })}
        {l?.length ? (
          <>
            <View style={{ marginTop: 18 }}>{soft(t.scanNote)}</View>
            <Btn label={sor ? t.scanClearSure : t.scanClear} color={sor ? c.hemen : undefined} onPress={() => { if (!sor) return setSor(true); taramaYaz([]); setL([]); setSor(false); }} style={{ alignSelf: 'flex-start', marginLeft: -12, marginTop: 6 }} />
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}
