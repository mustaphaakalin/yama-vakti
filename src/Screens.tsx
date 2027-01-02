import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import type { Lang } from './i18n';
import { kisaTarih, onda, saatli, yuzde } from './bicim';
import { izlemeler, type Is, type Isler, type Settings, type Store } from './store';
import { ara, dizinAra, gunFarki, gunlere, roleUyar, siddet, SITE, sonTarihler } from './suz';
import { ROLLER, type Akis, type Bildirim, type Dizin, type KaynakId, type Ozet, type Rol, type Seviye, type Siddet, type Zararli } from './tur';
import { dagitimAdi, dagitimlar, debMi, paketBak, paketSatirlari, type PaketTablo } from './dagitim';
import { destekBak, type DestekUrun } from './destek';
import { acikSeviye, hukumBul, izlemeAdi, yakalar, type Hukum } from './hukum';
import { haftaOzeti } from './ozet';
import { paketSirala } from './paketler';
import { parcala, type Sonuc } from './surum';
import { Btn, F, Head, icerik, Ok, Secenek, seviyeRengi, siddetRengi, SureCizgisi, T, useTheme } from './ui';
import { bildirimGetir, destekGetir, dizinGetir, paketGetir, useDosya, useTablolar, zararliGetir } from './veri';

export const ac = (url: string) => {
  if (!/^(https?|mailto):/i.test(url)) return;
  if (Platform.OS !== 'web') return void Linking.openURL(url).catch(() => {});
  // Tarayıcıda gerçek bağlantı kullanılır: window.open bazı yerlerde engellenir, noopener ile yeni sekme sayfamıza erişemez.
  const a = document.createElement('a');
  Object.assign(a, { href: url, target: '_blank', rel: 'noopener noreferrer' });
  document.body.appendChild(a);
  a.click();
  a.remove();
};
type Ac = (id: string) => void;

export function HukumYazi({ h }: { h?: Hukum }) {
  const { c, t } = useTheme();
  if (!h) return null;
  const renk = { etkileniyor: c.hemen, belirsiz: c.hafta, etkilenmiyor: c.planla }[h.sonuc.durum];
  return (
    <T size={15} w="bold" color={renk} style={{ marginTop: 6 }}>
      {t.verdict[h.sonuc.durum](h.ad, h.sonuc.duzeltilen, h.sonuc.duyuru, h.sonuc.pro)}
    </T>
  );
}
type Acik = ReturnType<typeof acikSeviye>;
function AcikYazi({ a, ham }: { a?: Acik; ham: Seviye }) {
  const { c, t } = useTheme();
  if (!a?.acik) return null;
  return (
    <T size={14} w="bold" color={seviyeRengi(c, a.seviye)} style={{ marginTop: 6 }}>
      {a.seviye !== ham ? t.openRaised(t.seviye[a.seviye]) : t.openSame}
    </T>
  );
}
/** Listedeki tek zafiyet: ürün, ne olduğu, gerekçesi ve kaynakları. */
export function Satir({ k, dil, onAc, seviye, hukum, is, acik }: { k: Ozet; dil: Lang; onAc: Ac; seviye?: boolean; hukum?: Hukum; is?: Is; acik?: Acik }) {
  const { c, t } = useTheme();
  // Puan zaten sağda yazar; "CVSS 7 veya üstü" satırda yinelenmez.
  const neden = k.nedenler.find((n) => !['cvss7', 'dusuk'].includes(n));
  const olcu = [k.epss !== undefined && k.epss >= 0.01 && `EPSS ${yuzde(k.epss, dil)}`, kisaTarih(k.tarih, dil)].filter(Boolean).join('  ·  ');
  return (
    <Pressable
      testID="satir"
      accessibilityRole="button"
      onPress={() => onAc(k.id)}
      style={({ pressed }) => [s.satir, { borderBottomColor: c.line, backgroundColor: pressed ? c.field : c.ground }]}
    >
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <View style={{ flex: 1 }}>
          <T size={18} w="medium" lh={1.3} numberOfLines={2}>
            {k.urun}
          </T>
          <T size={15} lh={1.4} numberOfLines={2} style={{ marginTop: 2 }}>
            {k.baslik}
          </T>
        </View>
        <View style={{ minWidth: 50, alignItems: 'flex-end' }} accessible accessibilityLabel={k.cvss === undefined ? t.noCvss : `CVSS ${onda(k.cvss, dil)}, ${t.siddet[siddet(k)]}`}>
          <T size={26} w="medium" lh={1.1} color={k.cvss === undefined ? c.soft : siddetRengi(c, siddet(k))} maxFontSizeMultiplier={1.1}>
            {k.cvss === undefined ? '–' : onda(k.cvss, dil)}
          </T>
          <T size={13} color={c.soft} lh={1.3}>
            CVSS
          </T>
        </View>
      </View>
      {is ? (
        <T size={15} w="bold" color={c.accent} style={{ marginTop: 6 }}>
          ✓ {t.is[is]}
        </T>
      ) : null}
      <HukumYazi h={hukum} />
      <AcikYazi a={acik} ham={k.oncelik} />
      {seviye || neden ? (
        <T size={14} w="medium" color={seviyeRengi(c, k.oncelik)} style={{ marginTop: 6 }}>
          {[seviye && t.seviye[k.oncelik], neden && t.neden[neden]].filter(Boolean).join('. ')}
        </T>
      ) : null}
      <T size={14} color={c.soft} style={{ marginTop: neden ? 0 : 6 }}>
        {[k.id, olcu].join('  ·  ')}
      </T>
      <T size={14} color={c.soft}>
        {t.sources}: {k.kaynaklar.map((x) => t.kaynak[x]).join(', ')}
      </T>
    </Pressable>
  );
}
/** Akışta olmayan, dizinden bulunan düşük öncelikli kayıt. */
function DizinSatir({ x, dil, hukum, acik }: { x: Dizin[number]; dil: Lang; hukum?: Hukum; acik?: Acik }) {
  const { c, t } = useTheme();
  return (
    <Pressable accessibilityRole="link" accessibilityHint={t.openCve} onPress={() => ac(cveAdres(x[0]))} style={[s.satir, { borderBottomColor: c.line }]}>
      <T size={16} w="medium" lh={1.3}>
        {x[1]}
      </T>
      <HukumYazi h={hukum} />
      <AcikYazi a={acik} ham={x[2]} />
      <T size={14} color={c.soft}>
        {x[0]} {'  ·  '} {t.seviye[x[2]]} {'  ·  '} {kisaTarih(x[3], dil)}
      </T>
    </Pressable>
  );
}
/** Ürün adından izlenecek ad. "Red Hat", "Six Apart" gibi adlarda kısa ilk kelime tek başına başka ürünleri de yakalar. */
export const ilkAd = (urun: string) => /^[A-Z][a-z]{1,2} [A-Z][a-z]+/.exec(urun)?.[0] ?? urun.split(/[\s/,]+/)[0];
export const cveAdres = (id: string) => (id.startsWith('GHSA') ? `https://github.com/advisories/${id}` : `https://www.cve.org/CVERecord?id=${id}`);

function Girdi({ deger, yaz, ipucu, onBitti, en = 1, boy = 60 }: { boy?: number; deger: string; yaz: (x: string) => void; ipucu: string; onBitti?: () => void; en?: number }) {
  const { c, d } = useTheme();
  return (
    <TextInput
      value={deger}
      onChangeText={yaz}
      onSubmitEditing={onBitti}
      placeholder={ipucu}
      accessibilityLabel={ipucu}
      placeholderTextColor={c.soft}
      autoCorrect={false}
      autoCapitalize="none"
      maxLength={boy}
      returnKeyType={onBitti ? 'done' : 'search'}
      clearButtonMode="while-editing"
      style={[s.input, { fontSize: 17 * d.k, color: c.ink, backgroundColor: c.field, flex: en }]}
    />
  );
}
function Bos({ yazi, dugme, onDugme }: { yazi: string; dugme?: string; onDugme?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingVertical: 28, alignItems: 'flex-start' }}>
      <T color={c.soft}>{yazi}</T>
      {dugme && onDugme ? <Btn label={dugme} bg={c.field} onPress={onDugme} style={{ marginTop: 14 }} /> : null}
    </View>
  );
}

export type Git = (r: 'rol' | 'settings' | 'son' | 'bildirim' | 'izle' | 'ozet' | 'oneri') => void;
type Suzgec = 'hepsi' | 'hemen' | 'hafta';
/** acik: "tarih|şiddet" olarak tamamı açılmış gruplar. gun: listede kaç gün gösterildiği. */
type Sec = { suzgec: Suzgec; q: string; adet: number; gun: number; acik: string[] };
export const ILK_SEC: Sec = { suzgec: 'hepsi', q: '', adet: 40, gun: 3, acik: [] };
const GRUPTA = 5;
type Oge = { k: string; gun: string; adet: number } | { k: string; siddet: Siddet; adet: number } | { k: string; o: Ozet } | { k: string; kalan: number; siddet: Siddet };

export function Home({ store, akis, durum, yenile, w, sec, setSec, git, onAc }: {
  store: Store; akis: Akis | null; durum: 'aliniyor' | 'tamam' | 'hata'; yenile: () => void; w: number;
  /** Ayrıntıdan dönünce aynı seçim ve arama dursun diye App'te tutulur. */
  sec: Sec; setSec: (f: (x: Sec) => Sec) => void; git: Git; onAc: Ac;
}) {
  const { c, t, d } = useTheme();
  const dil = store.lang;
  const rol = store.state.rol ?? 'hepsi';
  const { isler } = store.state;
  const simdi = Date.now();
  const rolde = useMemo(() => (akis?.kayitlar ?? []).filter((k) => roleUyar(k, rol)), [akis, rol]);
  // Kullanıcının bitirdiği iş, "en yakın son tarih" olarak karşısına çıkmaz.
  const son = useMemo(() => sonTarihler(rolde.filter((k) => !isler[k.id]), simdi), [rolde, isler]);
  const q = sec.q.trim();
  const arar = q.length >= 2;
  // Arama rol süzgecini aşar: birinin adıyla aradığı ürünü "senin alanın değil" diye saklamak yanıltıcı olur.
  const liste = useMemo(() => (arar ? ara(akis?.kayitlar ?? [], q) : sec.suzgec === 'hepsi' ? rolde : rolde.filter((k) => k.oncelik === sec.suzgec)), [akis, rolde, arar, q, sec.suzgec]);
  const gruplar = useMemo(() => (arar ? [] : gunlere(liste, dil === 'tr')), [arar, liste, dil]);
  const ogeler = useMemo<Oge[]>(() => {
    if (arar) return liste.slice(0, sec.adet).map((o) => ({ k: o.id, o }));
    return gruplar.slice(0, sec.gun).flatMap((g) => [
      { k: g.tarih, gun: g.tarih, adet: g.adet },
      ...g.siddetler.flatMap((x): Oge[] => {
        const k = `${g.tarih}|${x.siddet}`;
        const l = sec.acik.includes(k) ? x.kayitlar : x.kayitlar.slice(0, GRUPTA);
        const kalan = x.kayitlar.length - l.length;
        return [{ k, siddet: x.siddet, adet: x.kayitlar.length }, ...l.map((o) => ({ k: o.id, o })), ...(kalan ? [{ k: `${k}+`, kalan, siddet: x.siddet }] : [])];
      }),
    ]);
  }, [arar, liste, gruplar, sec.adet, sec.gun, sec.acik]);
  const gunAdi = (x: string) => {
    const f = gunFarki(x, simdi);
    return f === 0 ? t.today : f === -1 ? t.yesterday : kisaTarih(x, dil);
  };
  const eski = akis && simdi - Date.parse(akis.uretim) > 3 * 36e5;
  const ilk = son[0];
  const gunler = Array.from({ length: 15 }, (_, i) => son.find((x) => x.gun === i)?.kayitlar.length ?? 0);
  const urunler = [...new Set(ilk?.kayitlar.map((k) => k.urun))];
  const orta = { width: '100%', maxWidth: d.en, alignSelf: 'center' } as const;
  const rolAdi = rol === 'hepsi' ? t.all : t.rol[rol];
  const buyuk = ilk ? (ilk.gun === 0 ? t.today : t.days(ilk.gun)) : t.noDeadline;

  const ust = (
    <View>
      <View style={{ backgroundColor: c.band }}>
        <View style={[s.row, orta, { paddingHorizontal: 20 }]}>
          <Btn label={rolAdi} a11y={t.changeField(rolAdi)} color={c.bandText} onPress={() => git('rol')} style={{ marginLeft: -12, flexShrink: 1 }} />
          <Btn label={t.settings} color={c.bandText} onPress={() => git('settings')} style={{ marginRight: -12 }} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t.deadline}: ${buyuk}. ${urunler.join(', ')}. ${t.deadlinesOpen}`} onPress={() => git('son')}>
          <View style={[orta, { paddingHorizontal: 20, paddingTop: 20 }]}>
            <T size={18} color={c.bandSoft}>
              {t.deadline}
            </T>
            <T size={ilk ? 54 : 30} w="medium" lh={1.2} color={c.bandText} maxFontSizeMultiplier={1.1}>
              {buyuk}
            </T>
            {ilk ? (
              <T size={17} color={c.bandText} numberOfLines={2} style={{ marginTop: 2 }}>
                {urunler.slice(0, 2).join(', ')}
                {ilk.kayitlar.length > Math.min(2, urunler.length) ? t.more(ilk.kayitlar.length - Math.min(2, urunler.length)) : ''}
              </T>
            ) : null}
          </View>
          {/* Geniş ekranda çizgi de içerik sütununda kalır; yoksa altındaki yazılardan kopar. */}
          <View style={[orta, { marginTop: 6 }]}>
            <SureCizgisi w={Math.min(w, d.en)} gunler={gunler} bugun={t.today} c={c} />
          </View>
          <View style={[s.row, orta, { paddingHorizontal: 20 }]}>
            <T size={14} color={c.bandSoft}>
              {t.today}
            </T>
            <T size={14} color={c.bandSoft}>
              {t.stripHelp}
            </T>
          </View>
          <View style={[orta, { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 }]}>
            {gunler.some(Boolean) ? (
              <T testID="cizgiNotu" size={14} color={c.bandSoft}>
                {t.stripNote}
              </T>
            ) : null}
            {ilk ? (
              <T size={15} w="medium" color={c.bandText} style={{ marginTop: 6, textDecorationLine: 'underline' }}>
                {t.deadlinesOpen}
              </T>
            ) : null}
          </View>
        </Pressable>
      </View>
      <View style={[orta, { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6 }]}>
        {store.state.izlenen.length || store.state.kartKapali || arar ? null : (
          <View testID="izleKarti" style={{ borderRadius: 18, backgroundColor: c.field, padding: 16, marginBottom: 14 }}>
            <T size={18} w="medium" accessibilityRole="header">{t.cardTitle}</T>
            <T size={15} color={c.soft} style={{ marginTop: 4 }}>{t.cardBody}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <Btn label={t.cardAdd} bg={c.accent} color={c.ground} onPress={() => git('izle')} />
              <Btn label={t.cardLater} onPress={store.kartKapat} />
            </View>
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label={t.bulletins} bg={c.field} onPress={() => git('bildirim')} style={{ flex: 1, paddingHorizontal: 8 }} />
          <Btn label={t.watching} bg={c.field} onPress={() => git('izle')} style={{ flex: 1, paddingHorizontal: 8 }} />
        </View>
        <Btn label={t.week} bg={c.field} onPress={() => git('ozet')} style={{ marginTop: 10 }} />
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <Girdi deger={sec.q} yaz={(x) => setSec((o) => ({ ...o, q: x, adet: 40 }))} ipucu={t.search} />
        </View>
        {arar ? null : (
          <View style={{ marginTop: 12 }}>
            <Secenek
              deger={sec.suzgec}
              sec={(v) => setSec((o) => ({ ...o, suzgec: v, gun: 3, acik: [] }))}
              renk={(v) => (v === 'hepsi' ? c.accent : seviyeRengi(c, v))}
              opts={[['hepsi', t.all], ['hemen', t.seviye.hemen], ['hafta', t.seviye.hafta]] as [Suzgec, string][]}
            />
            <T size={14} color={c.soft} style={{ marginTop: 10 }}>
              {t.count(liste.length)}. {sec.suzgec === 'hepsi' ? t.allHelp : t.seviyeAcik[sec.suzgec]}
            </T>
          </View>
        )}
        {akis && (durum === 'hata' || eski) ? (
          <T size={14} w="medium" color={c.hafta} style={{ marginTop: 6 }}>
            {durum === 'hata' ? t.offline : t.stale(saatli(akis.uretim, dil))}
          </T>
        ) : akis ? (
          <T size={14} color={c.soft} style={{ marginTop: 2 }}>
            {t.updated(saatli(akis.uretim, dil))}
          </T>
        ) : null}
        {/* Sitede adres zaten görünür; uygulamada aynı içeriğin bilgisayardan da açılabildiğini söyler. */}
        {Platform.OS === 'web' ? null : (
          <Pressable testID="siteAdi" accessibilityRole="link" hitSlop={10} onPress={() => ac(SITE)} style={{ alignSelf: 'flex-start', marginTop: 6 }}>
            <T size={14} w="medium" color={c.accent}>
              {SITE.replace('https://', '')}
            </T>
          </Pressable>
        )}
        {dil === 'tr' && !arar && sec.suzgec === 'hepsi' && akis?.sgb?.length ? (
          <View testID="sgbSon" style={{ marginTop: 18, borderRadius: 18, backgroundColor: c.field, paddingVertical: 8 }}>
            <T size={15} w="medium" color={c.soft} style={{ paddingHorizontal: 16, paddingTop: 6 }} accessibilityRole="header">
              {t.sgbLatest}
            </T>
            {akis.sgb.map((b) => {
              const id = b.cve.find((x) => akis.kayitlar.some((k) => k.id === x));
              return (
                <Pressable key={b.no} accessibilityRole="button" onPress={() => (id ? onAc(id) : git('bildirim'))} style={({ pressed }) => ({ paddingHorizontal: 16, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
                  <T size={16} w="medium" lh={1.35} numberOfLines={2}>
                    {b.baslik}
                  </T>
                  <T size={14} color={c.soft}>
                    {b.no} {'  ·  '} {gunAdi(b.tarih)}
                  </T>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
  return (
    <FlatList
      testID="akis"
      style={{ flex: 1, backgroundColor: c.ground }}
      data={ogeler}
      keyExtractor={(x) => x.k}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={ust}
      renderItem={({ item }) => (
        <View style={orta}>
          {'o' in item ? (
            <Satir k={item.o} dil={dil} onAc={onAc} seviye={arar} is={isler[item.o.id]?.is} />
          ) : 'gun' in item ? (
            <View style={[s.row, { paddingHorizontal: 20, paddingTop: 30 }]}>
              <T size={24} w="medium" lh={1.25} accessibilityRole="header">
                {gunAdi(item.gun)}
              </T>
              <T size={15} color={c.soft}>
                {t.count(item.adet)}
              </T>
            </View>
          ) : 'kalan' in item ? (
            <Btn label={t.moreIn(item.kalan, t.siddet[item.siddet])} onPress={() => setSec((o) => ({ ...o, acik: [...o.acik, item.k.slice(0, -1)] }))} style={{ alignSelf: 'flex-start', marginLeft: 8 }} />
          ) : (
            <View style={[s.siddet, { backgroundColor: c.field }]}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: siddetRengi(c, item.siddet) }} />
              <T size={16} w="medium" color={siddetRengi(c, item.siddet)} accessibilityRole="header">
                {t.siddet[item.siddet]} {item.adet}
              </T>
            </View>
          )}
        </View>
      )}
      refreshControl={<RefreshControl refreshing={durum === 'aliniyor' && !!akis} onRefresh={yenile} tintColor={c.accent} />}
      ListFooterComponent={
        <View style={[orta, { paddingBottom: 40 + d.alt }]}>
          {!arar && gruplar.length > sec.gun ? <Btn label={t.showMore} bg={c.field} onPress={() => setSec((o) => ({ ...o, gun: o.gun + 3 }))} style={{ margin: 20 }} /> : null}
          {arar && liste.length > sec.adet ? <Btn label={t.showMore} bg={c.field} onPress={() => setSec((o) => ({ ...o, adet: o.adet + 60 }))} style={{ margin: 20 }} /> : null}
          {!akis ? durum === 'hata' ? <Bos yazi={t.failed} dugme={t.retry} onDugme={yenile} /> : <Bos yazi={t.loading} /> : null}
          {akis && arar && liste.length <= sec.adet ? <DizinEk uyar={(_, y) => q.toLowerCase().split(/\s+/).every((p) => y.toLowerCase().includes(p))} anahtar={q} akis={akis.kayitlar} dil={dil} bosMu={!liste.length} bosYazi={t.empty} /> : null}
          {akis && !arar && !liste.length ? <Bos yazi={t.empty} /> : null}
          <View style={{ marginHorizontal: 20, marginTop: 28, paddingTop: 20, borderTopWidth: 1, borderTopColor: c.line }}>
            <Btn label={t.feedback} bg={c.field} onPress={() => git('oneri')} />
          </View>
        </View>
      }
    />
  );
}
function DizinEk({ uyar, anahtar, akis, dil, bosMu, bosYazi, bak }: { /** Kaydın sürüm sonucu, internete açık durumu ve sırası. */ bak?: (k: Pick<Ozet, 'id' | 'oncelik' | 'yerel'>, yazi: string) => Bakis; uyar: (id: string, y: string) => boolean; anahtar: string; akis: Ozet[]; dil: Lang; bosMu: boolean; bosYazi: string }) {
  const { c, t } = useTheme();
  const { veri, hata, yeniden } = useDosya(dizinGetir, 'dizin');
  const l = useMemo(() => {
    const e = (veri ? dizinAra(veri, akis, uyar) : []).map((x) => ({ x, b: bak?.({ id: x[0], oncelik: x[2], ...(x[4] ? { yerel: 1 as const } : {}) }, x[1]) }));
    return bak ? e.sort((p, q) => p.b!.sira - q.b!.sira) : e;
  }, [veri, akis, anahtar, bak]);
  if (hata) return <Bos yazi={t.failed} dugme={t.retry} onDugme={yeniden} />;
  if (!veri) return <Bos yazi={t.loading} />;
  if (!l.length) return bosMu ? <Bos yazi={bosYazi} /> : null;
  return (
    <View>
      <T size={17} w="medium" color={c.soft} accessibilityRole="header" style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 4 }}>
        {t.low} ({l.length})
      </T>
      {l.slice(0, 60).map(({ x, b }) => (
        <DizinSatir key={x[0]} x={x} dil={dil} hukum={b?.h} acik={b?.a} />
      ))}
    </View>
  );
}

/** İlk açılışta ve bandın solundaki addan açılır. */
export function RolScreen({ store, onBack, onDone }: { store: Store; onBack?: () => void; onDone: () => void }) {
  const { c, t, d } = useTheme();
  const st = store.state.rol;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.roleTitle} onBack={onBack} />
      <T color={c.soft} style={{ paddingHorizontal: 20, marginBottom: 10 }}>
        {t.roleHelp}
      </T>
      {(['hepsi', ...ROLLER] as const).map((r) => (
        <Pressable
          key={r}
          testID={`rol-${r}`}
          accessibilityRole="button"
          aria-selected={st === r}
          onPress={() => {
            store.setRol(r);
            onDone();
          }}
          style={({ pressed }) => [s.rol, { backgroundColor: st === r ? c.accent : c.field, opacity: pressed ? 0.7 : 1 }]}
        >
          <T size={19} w="medium" color={st === r ? c.ground : c.ink}>
            {r === 'hepsi' ? t.all : t.rol[r]}
          </T>
          <T size={15} color={st === r ? c.ground : c.soft}>
            {t.roleDesc[r]}
          </T>
        </Pressable>
      ))}
      <T size={14} color={c.soft} style={{ paddingHorizontal: 20, paddingTop: 14 }}>
        {t.roleNote}
      </T>
      <T size={14} color={c.soft} style={{ paddingHorizontal: 20, paddingTop: 10 }}>
        {t.disclaimer}
      </T>
      <Btn label={t.terms} onPress={() => ac(t.termsUrl)} style={{ alignSelf: 'flex-start', marginLeft: 8 }} />
    </ScrollView>
  );
}

export function SonScreen({ akis, rol, dil, isler, onBack, onAc }: { akis: Akis | null; rol: Rol | 'hepsi'; dil: Lang; isler: Isler; onBack: () => void; onAc: Ac }) {
  const { c, t, d } = useTheme();
  const l = useMemo(() => sonTarihler((akis?.kayitlar ?? []).filter((k) => roleUyar(k, rol)), Date.now()), [akis, rol]);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.deadlines} onBack={onBack} />
      <T color={c.soft} style={{ paddingHorizontal: 20 }}>
        {t.dueNote}
      </T>
      {!l.length ? <Bos yazi={t.noDeadline} /> : null}
      {l.map((g) => (
        <View key={g.tarih}>
          <View style={[s.row, { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 6 }]}>
            <T size={22} w="medium" color={g.gun <= 3 ? c.hemen : c.ink} accessibilityRole="header">
              {g.gun === 0 ? t.today : t.days(g.gun)}
            </T>
            <T color={c.soft}>{kisaTarih(g.tarih, dil)}</T>
          </View>
          {g.kayitlar.map((k) => (
            <Satir key={k.id} k={k} dil={dil} onAc={onAc} is={isler[k.id]?.is} />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

/** Son yedi gün; alan süzgecine uyar. Telegram'daki pazartesi özeti aynı hesabı bütün kayıtlarla yapar. */
export function OzetScreen({ akis, rol, dil, isler, onBack, onAc }: { akis: Akis | null; rol: Rol | 'hepsi'; dil: Lang; isler: Isler; onBack: () => void; onAc: Ac }) {
  const { c, t, d } = useTheme();
  const [hepsi, setHepsi] = useState(false);
  const o = useMemo(() => (akis ? haftaOzeti(akis.kayitlar.filter((k) => roleUyar(k, rol)), akis.uretim.slice(0, 10)) : null), [akis, rol]);
  const baslik = (x: string) => (
    <T size={22} w="medium" accessibilityRole="header" style={{ paddingHorizontal: 20, paddingTop: 30, paddingBottom: 4 }}>
      {x}
    </T>
  );
  return (
    <ScrollView testID="ozet" style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.week} onBack={onBack} />
      {!o ? <Bos yazi={t.loading} /> : (
        <>
          <View style={{ paddingHorizontal: 20 }}>
            <T color={c.soft}>
              {t.weekRange(kisaTarih(o.bas, dil), kisaTarih(o.son, dil))}. {rol === 'hepsi' ? t.all : t.rol[rol]}
            </T>
            <T size={18} w="medium" style={{ marginTop: 6 }}>
              {t.weekSum(o.toplam, o.kritik, o.yuksek)}
            </T>
          </View>
          {baslik(`${t.weekExploited} (${o.istismar.length})`)}
          {o.istismar.length ? null : <Bos yazi={t.weekNoExploited} />}
          {(hepsi ? o.istismar : o.istismar.slice(0, 8)).map((k) => <Satir key={k.id} k={k} dil={dil} onAc={onAc} is={isler[k.id]?.is} />)}
          {!hepsi && o.istismar.length > 8 ? <Btn label={t.showMore} bg={c.field} onPress={() => setHepsi(true)} style={{ margin: 20, marginBottom: 0 }} /> : null}
          {baslik(t.weekDue)}
          {o.tarihler.length ? null : <Bos yazi={t.noDeadline} />}
          {o.tarihler.slice(0, 12).map((k) => (
            <Pressable key={k.id} accessibilityRole="button" onPress={() => onAc(k.id)} style={[s.satir, { borderBottomColor: c.line }]}>
              <T size={16} w="medium" lh={1.35}>
                {k.urun}
              </T>
              <T size={14} color={c.soft}>
                {kisaTarih(k.son!, dil)} {'  ·  '} {k.id}
              </T>
            </Pressable>
          ))}
          {o.tarihler.length > 12 ? <T color={c.soft} style={{ paddingHorizontal: 20, paddingTop: 12 }}>{t.weekMore(o.tarihler.length - 12)}</T> : null}
          {o.urunler.length ? baslik(t.weekTop) : null}
          {o.urunler.map(([ad, n]) => (
            <View key={ad} style={[s.row, s.satir, { borderBottomColor: c.line, gap: 16 }]}>
              <T style={{ flexShrink: 1 }}>{ad}</T>
              <T w="medium">{t.count(n)}</T>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

export function BildirimScreen({ akis, dil, onBack, onAc }: { akis: Akis | null; dil: Lang; onBack: () => void; onAc: Ac }) {
  const { c, t, d } = useTheme();
  const [k, setK] = useState<'sgb' | 'ics' | 'zararli'>('sgb');
  const [q, setQ] = useState('');
  const [acik, setAcik] = useState<string | null>(null);
  const { veri, hata, yeniden } = useDosya(bildirimGetir, 'bildirim');
  const akista = useMemo(() => new Set(akis?.kayitlar.map((x) => x.id)), [akis]);
  const not_ = akis?.kaynaklar.find((x) => x.id === k)?.aciklama;
  const l = (veri ?? []).filter((b) => b.kaynak === k);
  const zararli = useDosya<Zararli | null>(() => (k === 'zararli' ? zararliGetir() : Promise.resolve(null)), `zararli-${k === 'zararli'}`);
  const secim = <Secenek deger={k} sec={setK} opts={[['sgb', t.sgbShort], ['ics', t.icsShort], ['zararli', t.malShort]]} />;
  if (k === 'zararli') {
    const s_ = q.trim().toLowerCase();
    const p = (zararli.veri ?? []).filter((x) => !s_ || x[2].toLowerCase().includes(s_));
    return (
      <FlatList
        testID="zararli"
        style={{ flex: 1, backgroundColor: c.ground }}
        contentContainerStyle={icerik(d)}
        keyboardShouldPersistTaps="handled"
        data={p}
        keyExtractor={(x) => `${x[0]}|${x[1]}|${x[2]}`}
        ListHeaderComponent={
          <View>
            <Head title={t.bulletinsTitle} onBack={onBack} />
            <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
              {secim}
              <T size={14} color={c.soft} style={{ marginTop: 10, marginBottom: 12 }}>
                {t.malHelp}
              </T>
              <View style={{ flexDirection: 'row' }}>
                <Girdi deger={q} yaz={setQ} ipucu={t.malSearch} />
              </View>
              {zararli.veri ? (
                <T size={14} color={c.soft} style={{ marginTop: 10 }}>
                  {t.count(p.length)}
                </T>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={zararli.hata ? <Bos yazi={t.failed} dugme={t.retry} onDugme={zararli.yeniden} /> : <Bos yazi={zararli.veri ? t.malEmpty : t.loading} />}
        renderItem={({ item: x }) => (
          <Pressable accessibilityRole="link" onPress={() => ac(cveAdres(x[0]))} style={[s.satir, { borderBottomColor: c.line }]}>
            <T size={16} w="medium" lh={1.35}>
              {x[2]}
            </T>
            <T size={14} color={c.soft}>
              {x[1]} {'  ·  '} {x[3] || t.malAll} {'  ·  '} {kisaTarih(x[4], dil)}
            </T>
          </Pressable>
        )}
      />
    );
  }
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: c.ground }}
      contentContainerStyle={icerik(d)}
      data={l}
      keyExtractor={(b) => b.no}
      ListHeaderComponent={
        <View>
          <Head title={t.bulletinsTitle} onBack={onBack} />
          <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
            {secim}
            <T size={14} color={c.soft} style={{ marginTop: 10 }}>
              {t.kaynakAcik[k]}
              {not_ ? `. ${t.sourceNote[not_]}` : ''}
            </T>
          </View>
        </View>
      }
      ListEmptyComponent={hata ? <Bos yazi={t.failed} dugme={t.retry} onDugme={yeniden} /> : <Bos yazi={veri ? t.empty : t.loading} />}
      renderItem={({ item }) => <BildirimSatir b={item} dil={dil} acik={acik === item.no} cevir={() => setAcik((x) => (x === item.no ? null : item.no))} akista={akista} onAc={onAc} />}
    />
  );
}
function BildirimSatir({ b, dil, acik, cevir, akista, onAc }: { b: Bildirim; dil: Lang; acik: boolean; cevir: () => void; akista: Set<string>; onAc: Ac }) {
  const { c, t } = useTheme();
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Pressable accessibilityRole="button" aria-expanded={acik} onPress={cevir} style={[s.row, { paddingHorizontal: 20, paddingVertical: 14, gap: 12 }]}>
        <View style={{ flex: 1 }}>
          <T size={17} w="medium" lh={1.35}>
            {b.baslik}
          </T>
          <T size={14} color={c.soft}>
            {b.no} {'  ·  '} {kisaTarih(b.tarih, dil)} {'  ·  '} {t.cveCount(b.cve.length)}
          </T>
        </View>
        <Ok acik={acik} color={c.soft} />
      </Pressable>
      {acik ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
          {b.etki ? <Parca baslik={t.impact} yazi={b.etki} /> : null}
          {b.cozum ? <Parca baslik={t.solution} yazi={b.cozum} /> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            {b.cve.slice(0, 30).map((id) => (
              <Btn key={id} label={id} bg={c.field} onPress={() => (akista.has(id) ? onAc(id) : ac(cveAdres(id)))} style={{ minHeight: 44, paddingHorizontal: 14 }} />
            ))}
            {b.cve.length > 30 ? <T color={c.soft} style={{ alignSelf: 'center' }}>+{b.cve.length - 30}</T> : null}
          </View>
          <Btn label={t.openSource} onPress={() => ac(b.url)} style={{ alignSelf: 'flex-start', marginLeft: -12, marginTop: 6 }} />
        </View>
      ) : null}
    </View>
  );
}
export function Parca({ baslik, yazi }: { baslik: string; yazi: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <T size={15} w="medium">
        {baslik}
      </T>
      <T size={15} selectable>
        {yazi}
      </T>
    </View>
  );
}

type Bakis = { h?: Hukum; a: Acik; sira: number };
const SEVIYE_SIRA: Record<Seviye, number> = { hemen: 0, hafta: 1, planla: 2, izle: 3 };
const KOMUT = "dpkg-query -W -f='${source:Package} ${source:Version}\\n' openssh-server";
export function IzleScreen({ store, akis, uyariRed, onBack, onAc, onTara }: { store: Store; akis: Akis | null; uyariRed: boolean; onBack: () => void; onAc: Ac; onTara: () => void }) {
  const { c, t, d } = useTheme();
  const [ad, setAd] = useState('');
  const [surum, setSurum] = useState('');
  const [depo, setDepo] = useState(false);
  const [dagitim, setDagitim] = useState('');
  const [bozuk, setBozuk] = useState('');
  const [bitenler, setBitenler] = useState(false);
  // Boş listeyle açıldıysa paketler ekrandan çıkana dek üstte kalır; birini seçince yeri değişmez, ikincisi de seçilebilir.
  const [hepsiAcik, setHepsiAcik] = useState(false);
  const [paketUstte] = useState(!store.state.izlenen.length);
  const kaydir = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { izlenen, surumler, isler } = store.state;
  const izleme = useMemo(() => izlemeler(store.state), [izlenen, surumler, store.state.dagitimlar, store.state.acik]);
  const tablo = useTablolar(izleme);
  const surumlu = izleme.some((x) => x.surum);
  const { veri: destek } = useDosya<DestekUrun[] | null>(() => (surumlu ? destekGetir() : Promise.resolve(null)), `destek-${surumlu}`);
  const { veri: zararli } = useDosya<Zararli | null>(() => (izlenen.length ? zararliGetir() : Promise.resolve(null)), `zararli-${izlenen.length > 0}`);
  // Dağıtım listesi, depodan kurulan bir paket eklenecekse gerekir.
  const depoTablo = useDosya<PaketTablo | null>(() => (depo ? paketGetir() : Promise.resolve(null)), `depo-${depo}`);
  const secenekler = useMemo(() => (depoTablo.veri ? dagitimlar(depoTablo.veri) : []), [depoTablo.veri]);
  const destekler = izleme.flatMap((x) => {
    if (!x.surum) return [];
    // Dağıtım paketinin desteğini üretici değil dağıtım verir.
    const [a, v] = x.dagitim ? x.dagitim.split('-') : [x.ad, x.surum];
    const y = destekBak(a, v, destek, Date.now());
    return y ? [{ ad: x.dagitim ? dagitimAdi(x.dagitim) : `${x.ad} ${x.surum}`, ...y }] : [];
  }).filter((x, i, l) => l.findIndex((y) => y.ad === x.ad) === i);
  const paketler = izleme.flatMap((x) => {
    if (!x.dagitim || !tablo.paket) return [];
    const g = dagitimAdi(x.dagitim);
    const y = paketSatirlari(tablo.paket, x.ad, x.dagitim)?.[0];
    if (!y) return [{ ad: x.ad, yazi: t.pkgNone(izlemeAdi(x), g), renk: c.hafta }];
    const r = paketBak(x.surum!, y[0], x.dagitim, x.ad);
    return [r === 'yamali' ? { ad: x.ad, yazi: t.pkgOk(izlemeAdi(x), g, y[0], y[1]), renk: c.planla } : r === 'guncelle' ? { ad: x.ad, yazi: t.pkgOld(izlemeAdi(x), g, y[0], y[1], !!y[3]), renk: c.hemen } : { ad: x.ad, yazi: t.pkgUnknown(izlemeAdi(x), g, y[0]), renk: c.hafta }];
  });
  // Birebir ad aranır: "react" izleyen kişiye "react-xyz" paketi için uyarı çıkmaz.
  const zararlilar = izlenen.flatMap((x) => (zararli ?? []).filter((y) => y[2].toLowerCase() === x.trim().toLowerCase()).slice(0, 1));
  const kayit = akis?.kayitlar ?? [];
  const uyar = useCallback((id: string, yazi: string) => izleme.some((x) => yakalar(x, id, yazi, tablo.paket)), [izleme, tablo]);
  /** Etkilenenler üstte, etkilenmeyenler altta. Aynı sonuçta kişiye göre öncelik, sonra internete açık olan önde. */
  const bak = useCallback((k: Pick<Ozet, 'id' | 'oncelik' | 'yerel'>, yazi: string): Bakis => {
    const h = hukumBul(k.id, yazi, izleme, tablo);
    const a = acikSeviye(k, yazi, izleme, tablo);
    return { h, a, sira: (h ? { etkileniyor: 0, belirsiz: 1, etkilenmiyor: 2 }[h.sonuc.durum] : 1) * 100 + SEVIYE_SIRA[a.seviye] * 10 + (a.acik ? 0 : 1) };
  }, [izleme, tablo]);
  const l = useMemo(() => kayit.flatMap((k) => { const yazi = `${k.urun} | ${k.baslik}`; return uyar(k.id, yazi) ? [{ k, ...bak(k, yazi) }] : []; }).sort((a, b) => a.sira - b.sira), [akis, uyar, bak]);
  const acik = l.filter((x) => !isler[x.k.id]);
  const biten = l.filter((x) => isler[x.k.id]);
  const say = (x: Sonuc['durum']) => acik.filter((y) => y.h?.sonuc.durum === x).length;
  // Öneriler, akışta en çok geçen satıcı/ürün adlarının ilk kelimesidir.
  const onerilen = useMemo(() => {
    const m = new Map<string, number>();
    for (const k of kayit) {
      const w = ilkAd(k.urun);
      if (w.length > 2 && /^[A-Z]/.test(w)) m.set(w, (m.get(w) ?? 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([x]) => x);
  }, [akis]);
  const ekle = useCallback(() => {
    const v = surum.trim();
    if (ad.trim().length < 2) return;
    if (depo && !dagitim) return setBozuk(t.pkgPick);
    if (depo ? !debMi(v) : v && !parcala(v)) return setBozuk(depo ? t.pkgBad : t.versionBad);
    setBozuk('');
    store.izle(ad, true, v, depo ? dagitim : undefined);
    setAd('');
    setSurum('');
  }, [ad, surum, depo, dagitim, store, t]);
  const duzenle = (x: (typeof izleme)[number]) => {
    setAd(x.ad);
    setSurum(x.surum ?? '');
    setDepo(!!x.dagitim);
    setDagitim(x.dagitim ?? '');
    setBozuk('');
    kaydir.current?.scrollTo({ y: 0 });
  };
  const izlenir = (x: string) => izlenen.some((y) => y.toLowerCase() === x.toLowerCase());
  const paketSec = (
    <View testID="paketler" style={{ marginTop: 22 }}>
      <T size={17} w="medium" accessibilityRole="header">{t.packs}</T>
      <T size={14} color={c.soft}>{t.packsHelp}</T>
      <View style={s.sarma}>
        {paketSirala(store.state.rol ?? 'hepsi').map((p) => {
          const on = p.urunler.every(izlenir);
          return <Btn key={p.id} label={`${on ? '✓' : '+'} ${t.pack[p.id]}`} a11y={t.packA11y(t.pack[p.id], p.urunler.join(', '), on)} selected={on} bg={on ? c.accent : c.field} color={on ? c.ground : c.ink} onPress={() => store.paketYap(p.urunler)} style={s.cip} />;
        })}
      </View>
    </View>
  );
  return (
    <ScrollView ref={kaydir} keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.watchTitle} onBack={onBack} />
      <View style={{ paddingHorizontal: 20 }}>
        <T color={c.soft}>{t.watchHelp}</T>
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <Girdi deger={ad} yaz={setAd} ipucu={depo ? t.pkgName : t.watchAdd} onBitti={ekle} />
        </View>
        <T size={14} color={c.soft} style={{ marginTop: 12, marginBottom: 6 }}>
          {t.kind}
        </T>
        <Secenek deger={depo ? 'depo' : 'uretici'} sec={(x) => { setDepo(x === 'depo'); setBozuk(''); }} opts={[['uretici', t.kindVendor], ['depo', t.kindDistro]]} />
        {depo ? (
          <View style={s.sarma}>
            {secenekler.map((x) => (
              <Btn key={x} label={dagitimAdi(x)} selected={dagitim === x} bg={dagitim === x ? c.accent : c.field} color={dagitim === x ? c.ground : c.ink} onPress={() => { setDagitim(x); setBozuk(''); }} style={s.cip} />
            ))}
            {secenekler.length ? null : <T size={14} color={c.soft}>{depoTablo.hata ? t.failed : t.loading}</T>}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Girdi deger={surum} yaz={setSurum} ipucu={depo ? t.pkgVersion : t.version} boy={80} onBitti={ekle} />
          <Btn label={t.add} bg={c.accent} color={c.ground} onPress={ekle} />
        </View>
        <T size={14} color={bozuk ? c.hemen : c.soft} style={{ marginTop: 8 }}>
          {bozuk || (depo ? t.pkgHelp : t.versionHelp)}
        </T>
        {depo ? (
          <T size={14} w="medium" selectable style={{ marginTop: 4 }}>
            {KOMUT}
          </T>
        ) : null}
        {paketUstte ? paketSec : null}
        {izleme.length ? (
          <View style={{ marginTop: 14 }}>
            {/* Uzun listede asıl sonuçlar aşağıda kaybolmasın; son eklenenler görünür kalır. */}
            {(hepsiAcik || izleme.length <= 7 ? izleme : izleme.slice(-5)).map((x) => (
              <View key={x.ad} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={t.editVersion(x.ad)} onPress={() => duzenle(x)} style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <T size={17} w="medium">{x.ad}</T>
                  <T size={14} color={x.surum ? c.soft : c.accent}>{x.surum ? [x.surum, x.dagitim && dagitimAdi(x.dagitim)].filter(Boolean).join('  ·  ') : t.addVersion}</T>
                </Pressable>
                <Btn label={`${x.acik ? '✓ ' : ''}${t.open}`} a11y={t.openA11y(x.ad, !!x.acik)} selected={!!x.acik} bg={x.acik ? c.accent : c.field} color={x.acik ? c.ground : c.ink} onPress={() => store.acikYap(x.ad, !x.acik)} style={[s.cip, { paddingHorizontal: 12 }]} />
                <Btn label="×" a11y={t.remove(x.ad)} bg={c.field} color={c.ink} onPress={() => store.izle(x.ad, false)} style={s.cip} />
              </View>
            ))}
            {izleme.length > 7 ? <Btn label={hepsiAcik ? t.watchLess : t.watchMore(izleme.length - 5)} bg={c.field} onPress={() => setHepsiAcik(!hepsiAcik)} style={{ marginVertical: 8 }} /> : null}
            <T size={14} color={c.soft} style={{ marginTop: 6 }}>
              {t.openHelp}
            </T>
            <Btn label={t.scan} bg={c.accent} color={c.ground} onPress={onTara} style={{ marginTop: 14 }} />
            {/* Bildirimi telefon üretir; tarayıcıda karşılığı yoktur. */}
            {Platform.OS === 'web' ? null : store.state.settings.uyari === 'izlenen' ? (
              <T size={14} color={uyariRed ? c.hemen : c.soft} style={{ marginTop: 10 }}>{uyariRed ? t.notifyDenied : t.alertIsOn}</T>
            ) : (
              <Btn label={t.alertOn} bg={c.field} onPress={() => store.setSetting('uyari', 'izlenen')} style={{ marginTop: 10 }} />
            )}
          </View>
        ) : null}
        {paketler.length ? (
          <View style={{ marginTop: 14 }}>
            {paketler.map((x) => (
              <T key={x.ad} size={15} w="medium" color={x.renk} style={{ marginBottom: 6 }}>
                {x.yazi}
              </T>
            ))}
            <T size={14} color={c.soft}>{t.pkgNote}</T>
          </View>
        ) : null}
        {zararlilar.map((x) => (
          <Pressable key={x[2]} accessibilityRole="link" onPress={() => ac(cveAdres(x[0]))} style={{ paddingTop: 14 }}>
            <T size={15} w="medium" color={c.hemen}>
              {t.malWatch(x[2])}
            </T>
          </Pressable>
        ))}
        {destekler.length ? (
          <View style={{ marginTop: 14 }}>
            {destekler.map((x) => (
              <T key={x.ad} size={15} w="medium" color={x.bitti ? c.hemen : c.ink} style={{ marginBottom: 6 }}>
                {t.support(x.ad, x.tarih && kisaTarih(x.tarih, store.lang), x.bitti)}
              </T>
            ))}
            <T size={14} color={c.soft}>
              {t.supportNote}
            </T>
          </View>
        ) : null}
        {paketUstte ? null : paketSec}
        {onerilen.some((x) => !izlenir(x)) ? (
          <>
            <T size={14} color={c.soft} style={{ marginTop: 18 }}>
              {t.popular}
            </T>
            <View style={s.sarma}>
              {onerilen.filter((x) => !izlenir(x)).map((x) => (
                <Btn key={x} label={`+ ${x}`} a11y={t.watchThis(x)} bg={c.field} onPress={() => store.izle(x, true)} style={s.cip} />
              ))}
            </View>
          </>
        ) : null}
      </View>
      {izlenen.length ? (
        <View style={{ marginTop: 22 }}>
          <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
            {l.length ? <T size={18} w="medium" accessibilityRole="header">{t.todo(acik.length, biten.length)}</T> : null}
            {l.length ? <T size={14} color={c.soft}>{t.todoHelp}</T> : null}
          </View>
          {acik.some((x) => x.h) ? (
            <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
              <T w="medium">{t.verdictSum(say('etkileniyor'), say('belirsiz'), say('etkilenmiyor'))}</T>
              <T size={14} color={c.soft}>
                {t.verdictNote}
              </T>
            </View>
          ) : null}
          {acik.slice(0, 80).map(({ k, h, a }) => (
            <Satir key={k.id} k={k} dil={store.lang} onAc={onAc} seviye hukum={h} acik={a} />
          ))}
          {biten.length ? <Btn label={bitenler ? t.hideDone : t.showDone(biten.length)} bg={c.field} onPress={() => setBitenler((x) => !x)} style={{ margin: 20, marginBottom: 0 }} /> : null}
          {bitenler ? biten.map(({ k }) => <Satir key={k.id} k={k} dil={store.lang} onAc={onAc} seviye is={isler[k.id].is} />) : null}
          <DizinEk uyar={uyar} bak={bak} anahtar={izlenen.join('|')} akis={kayit} dil={store.lang} bosMu={!l.length} bosYazi={t.watchEmpty} />
        </View>
      ) : null}
    </ScrollView>
  );
}

const KAYNAK_ADRES: Record<KaynakId, string> = {
  kev: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  sgb: 'https://siberguvenlik.gov.tr/guvenlik-bildirimleri',
  cve: 'https://www.cve.org',
  nvd: 'https://nvd.nist.gov',
  epss: 'https://www.first.org/epss/',
  euvd: 'https://euvd.enisa.europa.eu',
  ghsa: 'https://github.com/advisories',
  ics: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
  rhsa: 'https://access.redhat.com/security/security-updates/',
  debian: 'https://www.debian.org/security/',
  ubuntu: 'https://ubuntu.com/security/notices',
};
export function KaynakScreen({ akis, dil, onBack }: { akis: Akis | null; dil: Lang; onBack: () => void }) {
  const { c, t, d } = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.sourcesTitle} onBack={onBack} />
      <View style={{ paddingHorizontal: 20 }}>
        <T>{t.notOfficial}</T>
        <T w="medium" style={{ marginTop: 10, marginBottom: 6 }}>
          {t.disclaimer}
        </T>
        {(akis?.kaynaklar ?? []).map((k) => (
          <Pressable key={k.id} accessibilityRole="link" onPress={() => ac(KAYNAK_ADRES[k.id])} style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.line }}>
            <T size={18} w="medium">
              {t.kaynak[k.id]}
            </T>
            <T size={15}>{t.kaynakAcik[k.id]}</T>
            <T size={14} color={k.durum === 'tamam' ? c.soft : c.hemen}>
              {k.durum === 'tamam' && k.son ? t.sourceOk(saatli(k.son, dil), akis!.kayitlar.filter((x) => x.kaynaklar.includes(k.id)).length) : t.sourceBad(k.son && saatli(k.son, dil))}
              {k.aciklama ? `. ${t.sourceNote[k.aciklama] ?? ''}` : ''}
            </T>
          </Pressable>
        ))}
        <T size={22} w="medium" accessibilityRole="header" style={{ marginTop: 32 }}>
          {t.method}
        </T>
        <T style={{ marginTop: 6 }}>{t.methodText}</T>
        {(['hemen', 'hafta', 'planla', 'izle'] as const).map((x) => (
          <View key={x} style={{ marginTop: 16 }}>
            <T size={17} w="medium" color={seviyeRengi(c, x)}>
              {t.seviye[x]}
            </T>
            <T>{t.methodRules[x]}</T>
          </View>
        ))}
        <T size={22} w="medium" accessibilityRole="header" style={{ marginTop: 32 }}>
          {t.abbrTitle}
        </T>
        {t.abbr.map(([kisa, acilim, ne]) => (
          <View key={kisa} style={{ marginTop: 14 }}>
            <T size={17} w="medium">
              {kisa}
            </T>
            <T size={15}>{acilim}</T>
            <T size={15} color={c.soft}>
              {ne}
            </T>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function SettingsScreen({ store, akis, uyariRed, onBack, onRol, onKaynak, onOneri }: { store: Store; akis: Akis | null; uyariRed: boolean; onBack: () => void; onRol: () => void; onKaynak: () => void; onOneri: () => void }) {
  const { c, t, d } = useTheme();
  const st = store.state.settings;
  const rol = store.state.rol ?? 'hepsi';
  const secim = <K extends keyof Settings>(key: K, label: string, opts: [Settings[K], string][], help?: string) => (
    <View style={{ paddingHorizontal: 20, paddingTop: 22 }}>
      <T size={17}>{label}</T>
      {help ? (
        <T size={14} color={c.soft}>
          {help}
        </T>
      ) : null}
      <View style={{ marginTop: 10 }}>
        <Secenek deger={st[key] as string} sec={(v) => store.setSetting(key, v as Settings[K])} opts={opts as [string, string][]} />
      </View>
    </View>
  );
  // Kanal adı veriden gelir; kanal açılınca uygulama güncellemesi gerekmeden düğme belirir.
  const kanal = akis?.telegram?.[store.lang] ?? akis?.telegram?.tr;
  const bag = { alignSelf: 'flex-start', marginLeft: 8 } as const;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={t.settings} onBack={onBack} />
      <View style={[s.row, { paddingHorizontal: 20, gap: 12 }]}>
        <T size={17}>{t.field}</T>
        <Btn label={rol === 'hepsi' ? t.all : t.rol[rol]} a11y={t.changeField(rol === 'hepsi' ? t.all : t.rol[rol])} bg={c.field} onPress={onRol} />
      </View>
      {/* Bildirimi telefon üretir; tarayıcıda karşılığı yoktur. */}
      {Platform.OS === 'web' ? null : secim('uyari', t.notify, [['kapali', t.notifyOff], ['izlenen', t.notifyWatch], ['hemen', t.notifyNow]], t.notifyHelp)}
      {Platform.OS !== 'web' && st.uyari === 'izlenen' ? secim('esik', t.level, [['hepsi', t.levels.hepsi], ['yuksek', t.levels.yuksek], ['kritik', t.levels.kritik]], t.levelHelp) : null}
      {uyariRed ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <T size={14} w="medium" color={c.hemen}>
            {t.notifyDenied}
          </T>
        </View>
      ) : null}
      {kanal && /^\w+$/.test(kanal) ? (
        <View style={{ marginHorizontal: 20, marginTop: 24, padding: 18, borderRadius: 18, backgroundColor: c.field }}>
          <T size={14} color={c.soft}>
            {t.telegramHelp}
          </T>
          <Btn label={t.telegram} bg={c.accent} color={c.ground} onPress={() => ac(`https://t.me/${kanal}`)} style={{ marginTop: 12 }} />
        </View>
      ) : null}
      <View style={{ marginHorizontal: 20, marginTop: 14, padding: 18, borderRadius: 18, backgroundColor: c.field }}>
        <T size={14} color={c.soft}>
          {t.rssHelp}
        </T>
        <T size={16} w="medium" selectable accessibilityRole="link" onPress={() => ac(t.rssUrl)} style={{ paddingVertical: 10 }}>
          {t.rssUrl.replace('https://', '')}
        </T>
        <T size={14} color={c.soft} style={{ marginTop: 8 }}>
          {t.apiHelp}
        </T>
        <T size={16} w="medium" selectable accessibilityRole="link" onPress={() => ac(t.apiUrl)} style={{ paddingVertical: 10 }}>
          {t.apiUrl.replace('https://', '')}
        </T>
      </View>
      {secim('lang', t.language, [['auto', t.auto], ['tr', 'Türkçe'], ['en', 'English']])}
      {secim('theme', t.theme, [['auto', t.auto], ['light', t.light], ['dark', t.dark]])}
      <T size={14} color={c.soft} style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 8 }}>
        {t.storage}
      </T>
      <Btn label={t.sourcesTitle} onPress={onKaynak} style={bag} />
      <Btn label={t.feedback} onPress={onOneri} style={bag} />
      <Btn label={t.terms} onPress={() => ac(t.termsUrl)} style={bag} />
      <Btn label={t.privacy} onPress={() => ac(t.privacyUrl)} style={bag} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  satir: { paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  rol: { marginHorizontal: 20, marginTop: 10, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 14 },
  input: { fontFamily: F.regular, minHeight: 52, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, minWidth: 0 },
  siddet: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginTop: 14, borderRadius: 12, paddingHorizontal: 14, minHeight: 40 },
  sarma: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  cip: { minHeight: 44, paddingHorizontal: 16 },
});
