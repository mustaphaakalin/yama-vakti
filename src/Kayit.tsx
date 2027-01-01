import React from 'react';
import { ScrollView, Share, View } from 'react-native';
import { kisaTarih, onda, yuzde } from './bicim';
import { izlemeler, type Store } from './store';
import { acikSeviye, hukumBul } from './hukum';
import { ac, cveAdres, HukumYazi, ilkAd, Parca } from './Screens';
import { SITE, sayfaliMi } from './suz';
import { rehberBul, rolOnerisi } from './rehber';
import { ROLLER, type KaynakId, type Kayit as Tam, type Neden, type Ozet } from './tur';
import { Btn, Head, icerik, seviyeRengi, T, useTheme } from './ui';
import { ayrintiGetir, useDosya, useTablolar } from './veri';

/** Kaydın her kaynaktaki sayfası; yalnızca gerçekten veri gelen kaynaklar gösterilir. */
const adresler = (k: Tam): [KaynakId, string, string][] => {
  const no = k.id;
  const l: [KaynakId, string, string][] = [];
  const var_ = (x: KaynakId) => k.kaynaklar.includes(x);
  if (var_('kev')) l.push(['kev', no, `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?field_cve=${no}`]);
  for (const b of k.bildirimler) l.push([b.kaynak, b.no, b.url]);
  if (var_('euvd') && k.euvd) l.push(['euvd', k.euvd.id, `https://euvd.enisa.europa.eu/vulnerability/${k.euvd.id}`]);
  if (var_('cve')) l.push(['cve', no, cveAdres(no)]);
  if (var_('nvd')) l.push(['nvd', no, `https://nvd.nist.gov/vuln/detail/${no}`]);
  if (var_('epss')) l.push(['epss', no, `https://api.first.org/data/v1/epss?cve=${no}`]);
  return l;
};

export function Kayit({ o, store, onBack }: { o: Ozet; store: Store; onBack: () => void }) {
  const { c, t, d } = useTheme();
  const dil = store.lang;
  const { veri: k, hata, yeniden } = useDosya(() => ayrintiGetir(o.id), o.id);
  const izleme = izlemeler(store.state);
  const tablo = useTablolar(izleme);
  const yazi = `${o.urun} | ${o.baslik}`;
  const hukum = hukumBul(o.id, yazi, izleme, tablo);
  const acik = acikSeviye(o, yazi, izleme, tablo);
  const renk = seviyeRengi(c, o.oncelik);
  const rehber = rehberBul(k?.cwe ?? [], dil);
  const rol = store.state.rol;
  const roller = rol && rol !== 'hepsi' ? [rol] : ROLLER.filter((r) => o.roller.includes(r));
  // Sistem, ağ ve donanım ekiplerine aynı işletme önerisi verilir; iki kez yazılmaz.
  const oneriler = (roller.length ? roller : (['sistem', 'yazilim'] as const)).reduce<{ r: string; y: string }[]>((a, r) => {
    const y = rolOnerisi(rehber, r);
    const e = a.find((x) => x.y === y);
    if (e) e.r = `${e.r}, ${t.rol[r].toLocaleLowerCase(dil)}`;
    else a.push({ r: t.rol[r], y });
    return a;
  }, []);
  const izlenecek = ilkAd(o.urun);
  const izleniyor = store.state.izlenen.some((x) => x.toLowerCase() === izlenecek.toLowerCase());
  const duzeltilen = k ? [...k.paketler.filter((p) => p.duzeltilen).map((p) => [p.ad, p.duzeltilen!]), ...k.urunler.filter((u) => u.duzeltilen.length).map((u) => [u.urun || u.satici, u.duzeltilen.join(', ')])].slice(0, 8) : [];
  const bolum = (ad: string, cocuk: React.ReactNode) => (
    <View style={{ marginTop: 32 }}>
      <T size={22} w="medium" accessibilityRole="header" style={{ marginBottom: 8 }}>
        {ad}
      </T>
      {cocuk}
    </View>
  );
  const cift = (ad: string, deger: string, not_?: string, key?: string) => (
    <View key={key ?? ad} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
        <T style={{ flexShrink: 1 }}>{ad}</T>
        <T w="medium" style={{ flexShrink: 1, textAlign: 'right' }}>
          {deger}
        </T>
      </View>
      {not_ ? (
        <T size={14} color={c.soft}>
          {not_}
        </T>
      ) : null}
    </View>
  );
  const soft = (x: string) => (
    <T size={14} color={c.soft}>
      {x}
    </T>
  );
  const is = store.state.isler[o.id];
  const paylas = () =>
    Share.share({ message: `${o.urun}: ${o.baslik}\n${t.seviye[o.oncelik]}: ${o.nedenler.map((n: Neden) => t.neden[n]).join('; ')}\n${dil === 'tr' && sayfaliMi(o) ? `${SITE}/cve/${o.id}` : cveAdres(o.id)}` }).catch(() => {});

  return (
    <ScrollView testID="kayit" style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)}>
      <Head title={o.urun} onBack={onBack} />
      <View style={{ paddingHorizontal: 20 }}>
        <T size={18} lh={1.4}>
          {o.baslik}
        </T>
        <T size={15} color={c.soft} selectable style={{ marginTop: 6 }}>
          {o.id}
          {k ? `  ·  ${t.published} ${kisaTarih(k.yayin, dil)}` : ''}
          {k?.kev ? `  ·  ${t.addedKev} ${kisaTarih(k.kev.eklendi, dil)}` : ''}
        </T>
        <View style={{ marginTop: 20, padding: 18, borderRadius: 18, backgroundColor: c.field }}>
          <T size={26} w="medium" lh={1.2} color={renk}>
            {t.seviye[o.oncelik]}
          </T>
          <T>{t.seviyeAcik[o.oncelik]}</T>
          {acik.acik ? (
            <T size={15} w="bold" color={seviyeRengi(c, acik.seviye)} style={{ marginTop: 6 }}>
              {acik.seviye !== o.oncelik ? t.openRaised(t.seviye[acik.seviye]) : t.openSame}
            </T>
          ) : null}
          {hukum ? (
            <>
              <HukumYazi h={hukum} />
              {soft(t.verdictNote)}
            </>
          ) : null}
          <T size={15} w="medium" style={{ marginTop: 14 }}>
            {t.why(t.seviye[o.oncelik])}
          </T>
          {o.nedenler.map((n) => (
            <T key={n} size={15}>
              {'• '}
              {t.neden[n]}
            </T>
          ))}
          {o.son ? (
            <>
              <T size={15} w="medium" style={{ marginTop: 14 }}>
                {t.due(kisaTarih(o.son, dil))}
              </T>
              {soft(t.dueNote)}
            </>
          ) : null}
        </View>
        <View style={{ marginTop: 18 }}>
          <T size={15} w="medium">{t.markTitle}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            {(['yapildi', 'etkilemez'] as const).map((x) => (
              <Btn key={x} label={`${is?.is === x ? '✓ ' : ''}${t.is[x]}`} selected={is?.is === x} bg={is?.is === x ? c.accent : c.field} color={is?.is === x ? c.ground : undefined} onPress={() => store.isaretle(o.id, x)} />
            ))}
          </View>
          <View style={{ marginTop: 8 }}>{soft(is ? t.marked(kisaTarih(is.tarih.slice(0, 10), dil)) : t.markHelp)}</View>
        </View>
        {!k ? (
          <View style={{ paddingVertical: 24, alignItems: 'flex-start' }}>
            <T color={c.soft}>{hata ? t.detailFail : t.loading}</T>
            {hata ? <Btn label={t.retry} bg={c.field} onPress={yeniden} style={{ marginTop: 12 }} /> : null}
            {hata ? <Btn label={t.openCve} onPress={() => ac(cveAdres(o.id))} style={{ marginLeft: -12 }} /> : null}
          </View>
        ) : (
          <>
            {bolum(
              t.whatToDo,
              <>
                {duzeltilen.length ? (
                  <View style={{ marginBottom: 14 }}>
                    {soft(t.fixed)}
                    {duzeltilen.map(([a, v], i) => cift(a, v, undefined, `${i}`))}
                  </View>
                ) : k.cozum || k.dagitim?.length ? null : (
                  <T style={{ marginBottom: 14 }}>{t.noFix}</T>
                )}
                {k.dagitim?.length ? (
                  <View style={{ marginBottom: 14 }}>
                    {soft(t.distro)}
                    {k.dagitim.map((x, i) => cift(`${x.d}, ${x.p}`, x.s, x.no, `d${i}`))}
                    <View style={{ marginTop: 8 }}>{soft(t.distroNote)}</View>
                  </View>
                ) : null}
                {k.cozum ? <Parca baslik={t.vendorFix} yazi={k.cozum} /> : null}
                {k.gecici ? <Parca baslik={t.workaround} yazi={k.gecici} /> : null}
                {k.uretici ? <Btn label={t.vendorPage} bg={c.field} onPress={() => ac(k.uretici!)} style={{ alignSelf: 'flex-start', marginBottom: 14 }} /> : null}
                {k.kev?.adli ? (
                  <T w="medium" color={c.hemen} style={{ marginBottom: 14 }}>
                    {t.forensic}
                  </T>
                ) : null}
                {oneriler.map((x) => (
                  <Parca key={x.r} baslik={t.guide(x.r)} yazi={x.y} />
                ))}
                {soft(rehber.ad ? `${rehber.ad}: ${rehber.ne} ${t.guideNote}` : t.guideNote)}
              </>,
            )}
            {bolum(
              t.scores,
              <>
                {!k.cvss.length && !k.epss && !k.ssvc ? <T>{t.noScore}</T> : null}
                {k.cvss.map((x, i) => cift(`CVSS ${x.surum}, ${x.kaynak}`, onda(x.puan, dil), x.vektor, `c${i}`))}
                {k.epss ? cift(t.epssLabel, yuzde(k.epss.olasilik, dil), t.epssRow(yuzde(k.epss.olasilik, dil), onda(k.epss.yuzdelik * 100, dil))) : null}
                {k.ssvc ? cift('SSVC, CISA', t.ssvcEx[k.ssvc.istismar] ?? k.ssvc.istismar, [t.ssvcAuto[k.ssvc.otomatik], t.ssvcImpact[k.ssvc.etki]].filter(Boolean).join(', ')) : null}
                {k.cwe.length ? cift('CWE', k.cwe.join(', ')) : null}
              </>,
            )}
            {bolum(
              t.description,
              <>
                {k.aciklama ? soft(t.original) : null}
                <T selectable style={{ marginTop: 4 }}>
                  {k.aciklama || t.noCveYet}
                </T>
                {k.kev ? (
                  <View style={{ marginTop: 16 }}>
                    <Parca baslik={t.requiredAction} yazi={k.kev.eylem} />
                  </View>
                ) : null}
              </>,
            )}
            {k.paketler.length
              ? bolum(
                  t.packages,
                  k.paketler.map((p, i) => cift(p.ad, p.duzeltilen ?? '', `${p.eko}  ·  ${p.aralik}`, `p${i}`)),
                )
              : null}
            {k.urunler.some((u) => u.etkilenen.length)
              ? bolum(
                  t.affected,
                  k.urunler
                    .filter((u) => u.etkilenen.length)
                    .map((u, i) => (
                      <View key={i} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}>
                        <T w="medium">{[u.satici, u.urun].filter(Boolean).join(' ')}</T>
                        <T size={15} color={c.soft}>
                          {t.affectedVersions}: {u.etkilenen.join('; ')}
                        </T>
                      </View>
                    )),
                )
              : null}
            {bolum(
              t.sources,
              <>
                {soft(t.disclaimer)}
                {adresler(k).map(([kay, ad, url], i) => (
                  <Btn key={i} label={`${t.kaynak[kay]}: ${ad}`} onPress={() => ac(url)} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
                ))}
              </>,
            )}
            {k.baglantilar.length
              ? bolum(
                  t.references,
                  k.baglantilar.map((u) => (
                    <T key={u} size={15} color={c.accent} accessibilityRole="link" onPress={() => ac(u)} style={{ paddingVertical: 12 }}>
                      {u}
                    </T>
                  )),
                )
              : null}
          </>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 28 }}>
          <Btn label={t.share} bg={c.accent} color={c.ground} onPress={paylas} />
          <Btn label={izleniyor ? t.watchedThis(izlenecek) : t.watchThis(izlenecek)} selected={izleniyor} bg={c.field} onPress={() => store.izle(izlenecek, !izleniyor)} />
        </View>
      </View>
    </ScrollView>
  );
}
