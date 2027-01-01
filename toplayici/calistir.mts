/**
 * Bütün kaynakları toplar, birleştirir ve web/veri altına statik JSON yazar.
 *   npm run topla               son çalışmadan bu yana değişenler
 *   npm run topla -- --gun=3    ilk çalışmada kaç gün geriye gidileceği (varsayılan 14)
 * Bir kaynağın düşmesi öbürlerini durdurmaz: son verisi kalır, durumu uygulamada "hata" görünür.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dagitimlar, paketOzeti, paketTablosu } from '../src/dagitim';
import type { DestekUrun } from '../src/destek';
import { dilim, DILIM_SAYISI, type Bildirim, type Kayit, type KaynakDurumu, type KaynakId, type Zararli } from '../src/tur';
import { json, sirayla } from './ag';
import * as B from './birlestir';
import { dosyalar, kovalar, paketKovalari } from '../sunucu/bicim';
import { cveGetir, degisenler } from './kaynaklar/cve';
import { dagitimGetir, SAKLAMA_BICIMI, type Dagitim, type Duyuru } from './kaynaklar/dagitim';
import { destekGetir } from './kaynaklar/destek';
import { epssGetir } from './kaynaklar/epss';
import { euvdGetir, euvdHepsi, type Euvd } from './kaynaklar/euvd';
import { ghsaGetir, zararliGetir } from './kaynaklar/ghsa';
import { icsGetir } from './kaynaklar/ics';
import { kevGetir } from './kaynaklar/kev';
import { nvdGetir, nvdOku } from './kaynaklar/nvd';
import { rhsaGetir } from './kaynaklar/rhsa';
import { sgbGetir, sgbOku } from './kaynaklar/sgb';
import { rss } from './rss';
import { bulunamadi, haritaXml, listeHtml, sayfaGuncelle, sayfaHtml, type Sayfa } from './sayfa';

const arg = (ad: string) => process.argv.find((x) => x.startsWith(`--${ad}=`))?.split('=')[1];
const GUN = 14;
const SAKLA = 21;
const cikti = arg('cikti') ?? 'web/veri';
const durumYolu = arg('durum') ?? 'durum/durum.json';
const simdi = new Date().toISOString();
const once = (g: number) => new Date(Date.parse(simdi) - g * 864e5).toISOString();
const ilkSinir = once(Number(arg('gun') ?? GUN));

type Durum = { imlec: Partial<Record<KaynakId, string>>; son: Partial<Record<KaynakId, string>>; kayitlar: Kayit[]; bildirimler: Bildirim[]; /** Kayıt biçimi değişince artar; eldeki kayıtlar bir kez yeniden okunur. */ bicim?: number; zararli?: { l: Zararli; imlec: string }; destek?: { l: DestekUrun[]; son: string }; euvd?: { l: Euvd[]; son: string }; dagitim?: Partial<Record<Dagitim, Duyuru[]>>; dagitimBicim?: Partial<Record<Dagitim, number>> };
const BICIM = 2;
let d: Durum = { imlec: {}, son: {}, kayitlar: [], bildirimler: [] };
try {
  d = JSON.parse(readFileSync(durumYolu, 'utf8'));
} catch (e: any) {
  // Dosya bozuksa sıfırdan başlamak yerine dur: yoksa yayımdaki veri sessizce küçülür.
  if (e.code !== 'ENOENT') throw e;
}
const h: B.Havuz = new Map(d.kayitlar.map((k) => [k.id, k]));
const bil = new Map(d.bildirimler.map((b) => [b.no, b]));
const kd = new Map<KaynakId, KaynakDurumu>();

async function kaynak(id: KaynakId, is: (sonra: string) => Promise<{ adet: number; imlec?: string; aciklama?: string }>) {
  const t = Date.now();
  try {
    const r = await is(d.imlec[id] ?? ilkSinir);
    d.imlec[id] = r.imlec ?? simdi;
    d.son[id] = simdi;
    kd.set(id, { id, durum: 'tamam', son: simdi, adet: r.adet, ...(r.aciklama ? { aciklama: r.aciklama } : {}) });
    console.log(`${id.padEnd(5)} tamam  ${String(r.adet).padStart(6)} kayıt  ${((Date.now() - t) / 1000).toFixed(1)} sn`);
  } catch (e: any) {
    kd.set(id, { id, durum: 'hata', son: d.son[id] ?? null, adet: 0 });
    console.log(`::warning::${id} alınamadı: ${e?.cause?.code ?? e?.message}`);
  }
}
/** Havuzda olmayan ama başka kaynağın söz ettiği CVE'leri getirir. */
async function tamamla(idler: string[]) {
  const { sonuc } = await sirayla([...new Set(idler)].filter((x) => !h.get(x)?.kaynaklar.includes('cve')), 24, cveGetir);
  for (const k of sonuc) if (k) B.cveEkle(h, k);
}

await kaynak('cve', async (sonra) => {
  const g = await degisenler(sonra);
  const eskiler = (d.bicim ?? 1) < BICIM ? [...h.keys()].filter((x) => x.startsWith('CVE-')) : [];
  const iste = [...new Set([...g.yeni, ...g.guncel.filter((x) => h.has(x)), ...eskiler])];
  const { sonuc, hata } = await sirayla(iste, 24, async (id) => ({ id, k: await cveGetir(id) }));
  // Birkaç eksik önemsiz; çoğu gelmediyse imleç ilerlemesin.
  if (hata > iste.length * 0.05 + 5) throw new Error(`${hata}/${iste.length} CVE indirilemedi`);
  for (const { id, k } of sonuc) k ? B.cveEkle(h, k) : h.delete(id);
  d.bicim = BICIM;
  return { adet: sonuc.length, imlec: g.imlec };
});
await kaynak('kev', async () => {
  const l = await kevGetir();
  const sinir = once(45).slice(0, 10);
  await tamamla(l.filter((x) => x.kev.eklendi >= sinir).map((x) => x.id));
  B.kevUygula(h, l, sinir);
  return { adet: l.length };
});
await kaynak('sgb', async (sonra) => {
  const l = arg('sgb') ? sgbOku(JSON.parse(readFileSync(arg('sgb')!, 'utf8'))) : await sgbGetir(sonra);
  if (!l.length) throw new Error('SGB listesi boş');
  for (const b of l) bil.set(b.no, b);
  await tamamla(l.flatMap((b) => b.cve));
  return { adet: l.length, ...(arg('sgb') ? { aciklama: 'ornek' } : {}) };
});
await kaynak('ics', async (sonra) => {
  const l = await icsGetir(sonra);
  for (const b of l) bil.set(b.no, b);
  await tamamla(l.flatMap((b) => b.cve));
  return { adet: l.length };
});
await kaynak('ghsa', async (sonra) => {
  const l = await ghsaGetir(sonra);
  await tamamla(l.flatMap((a) => (a.cve && a.bag.tarih >= once(SAKLA) ? [a.cve] : [])));
  B.ghsaUygula(h, l, once(SAKLA));
  return { adet: l.length };
});
await kaynak('rhsa', async (sonra) => {
  const l = await rhsaGetir(sonra);
  const n = B.rhsaUygula(h, l);
  console.log(`rhsa  ${l.length} bildirim, ${n} eşleşme`);
  return { adet: n };
});
for (const ad of ['debian', 'ubuntu'] as const) await kaynak(ad, async () => {
  const r = await dagitimGetir(ad, d.dagitim?.[ad] ?? [], d.dagitimBicim?.[ad] === SAKLAMA_BICIMI ? (d.imlec[ad] ?? null) : null);
  d.dagitimBicim = { ...d.dagitimBicim, [ad]: SAKLAMA_BICIMI };
  d.dagitim = { ...d.dagitim, [ad]: r.l };
  console.log(`${ad} ${r.yeni} duyuru okundu, ${r.l.length} saklanıyor`);
  return { adet: r.l.length, imlec: r.imlec };
});
await kaynak('euvd', async () => {
  const yeni = await euvdGetir();
  // Tam katalog altı saatte bir yenilenir; alınamazsa eldekiyle ve son kayıtlarla sürer.
  if (!d.euvd || Date.parse(simdi) - Date.parse(d.euvd.son) > 6 * 36e5) {
    try { d.euvd = { l: await euvdHepsi(), son: simdi }; } catch (e: any) { console.log(`::warning::EUVD kataloğu alınamadı: ${e?.message}`); }
  }
  const m = new Map([...(d.euvd?.l ?? []), ...yeni].map((x) => [x.cve, x]));
  const l = [...m.values()];
  await tamamla(l.filter((x) => x.istismar >= once(45).slice(0, 10)).map((x) => x.cve));
  B.euvdUygula(h, l);
  return { adet: l.length };
});
// SGB'nin yasal uyarısı içeriğin yazılı izin olmadan yeniden yayımlanmasını yasaklar (siberguvenlik.gov.tr/yasal-uyarilar).
// İzin alınana kadar metinler ne siteye, ne Telegram'a, ne de açık depodaki duruma yazılır; başlık, numara, CVE ve bağlantı kalır.
if (process.env.SGB_METIN_IZNI !== 'var') for (const b of bil.values()) if (b.kaynak === 'sgb') { delete b.etki; delete b.cozum; }
// Son iki haftanın bildirimlerinde geçip havuzda CVE kaydı olmayanlar: kaydı varsa alınır, yalnızca 404 dönen "kaydı yok" sayılır.
const kayitsiz = new Set<string>();
const eksik = [...bil.values()].filter((b) => b.tarih >= once(GUN).slice(0, 10)).flatMap((b) => b.cve).filter((x) => !h.get(x)?.kaynaklar.includes('cve'));
await sirayla([...new Set(eksik)], 12, async (id) => {
  try { const k = await cveGetir(id); if (k) B.cveEkle(h, k); else h.delete(id); } catch (e: any) { if (/\b404\b/.test(String(e?.message))) kayitsiz.add(id); }
});
if (eksik.length) console.log(`bildirim ${eksik.length} CVE arandı, ${kayitsiz.size} kaydı henüz yok`);
B.bildirimUygula(h, [...bil.values()], kayitsiz);
// NVD kısa aralıkla sorgulanmak istemez; iki saat dolmadan yeniden istenmez, eldeki puanlar kalır.
if (!process.env.NVD_AYNA && d.son.nvd && Date.parse(simdi) - Date.parse(d.son.nvd) < 115 * 60_000) kd.set('nvd', { id: 'nvd', durum: 'tamam', son: d.son.nvd, adet: 0 });
else await kaynak('nvd', async (sonra) => {
  // Geliştirme için: NVD'ye erişilemeyen ortamda aynı biçimi yayımlayan topluluk aynası.
  if (process.env.NVD_AYNA) {
    B.hesapla(h);
    const l = [...h.values()].filter((k) => k.oncelik !== 'izle' && k.id.startsWith('CVE-')).map((k) => k.id);
    const { sonuc } = await sirayla(l, 24, async (id) => {
      const [, y, n] = id.split('-');
      return nvdOku(await json(`https://raw.githubusercontent.com/fkie-cad/nvd-json-data-feeds/main/CVE-${y}/CVE-${y}-${n.slice(0, -2)}xx/${id}.json`, {}, 1));
    });
    return { adet: B.nvdHepsi(h, sonuc), aciklama: 'ayna' };
  }
  return { adet: B.nvdHepsi(h, await nvdGetir(sonra, !d.imlec.nvd)) };
});
await kaynak('epss', async () => ({ adet: B.epssUygula(h, await epssGetir()) }));

/** Asıl listeyi beslemeyen yan veriler: alınamazsa eldeki kalır, yayın durmaz. */
async function yan(ad: string, is: () => Promise<number>) {
  try { console.log(`${ad.padEnd(8)} ${await is()}`); } catch (e: any) { console.log(`::warning::${ad} alınamadı: ${e?.message}`); }
}
await yan('zararli', async () => {
  const y = await zararliGetir(d.zararli?.imlec ?? once(30));
  const nolar = new Set(y.map((x) => x[0]));
  // Adı boş satır geri çekilmiş bildirimdir: eskisini siler, kendisi yazılmaz.
  const l = [...y, ...(d.zararli?.l ?? []).filter((x) => !nolar.has(x[0]))].filter((x) => x[2] && x[4] >= once(30).slice(0, 10));
  d.zararli = { imlec: simdi, l: l.sort((a, b) => b[4].localeCompare(a[4]) || a[2].localeCompare(b[2])).slice(0, 6000) };
  return d.zararli.l.length;
});
// Destek tarihleri nadiren değişir; günde bir istek yeter.
if (!d.destek || Date.parse(simdi) - Date.parse(d.destek.son) > 23 * 36e5) await yan('destek', async () => {
  d.destek = { son: simdi, l: await destekGetir() };
  return d.destek.l.length;
});

// Pencereden çıkanlar silinir.
for (const k of h.values()) if (B.olayTarihi(k) < once(k.kev ? 60 : SAKLA).slice(0, 10)) h.delete(k.id);
for (const b of bil.values()) if (b.tarih < once(60).slice(0, 10)) bil.delete(b.no);
console.log(`dağıtım yaması olan ${B.dagitimUygula(h, Object.values(d.dagitim ?? {}).flat())} kayıt`);
B.hesapla(h);

const sira: KaynakId[] = ['kev', 'sgb', 'cve', 'nvd', 'epss', 'euvd', 'ghsa', 'rhsa', 'debian', 'ubuntu', 'ics'];
const { akis, dizin, secilen } = B.cikar(h, sira.map((s) => kd.get(s)!), simdi, GUN);
if (!akis.kayitlar.length) throw new Error('Akış boş çıktı, yayımlanmıyor');
const yaz = (ad: string, v: unknown) => writeFileSync(`${cikti}/${ad}`, JSON.stringify(v));
mkdirSync(`${cikti}/ayrinti`, { recursive: true });
const kanal = (s?: string) => (/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(s ?? '') ? { v: s } : null);
const [ktr, ken] = [kanal(process.env.TELEGRAM_KANAL_TR), kanal(process.env.TELEGRAM_KANAL_EN)];
if (ktr || ken) akis.telegram = { ...(ktr ? { tr: ktr.v } : {}), ...(ken ? { en: ken.v } : {}) };
akis.sgb = [...bil.values()].filter((b) => b.kaynak === 'sgb' && b.tarih >= once(3).slice(0, 10)).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.no.localeCompare(a.no, 'tr', { numeric: true })).slice(0, 3).map(({ no, baslik, tarih, cve }) => ({ no, baslik, tarih, cve }));
yaz('akis.json', akis);
yaz('dizin.json', dizin);
const surumler = B.surumTablosu(h, dizin.map((x) => x[0]));
yaz('surumler.json', surumler);
yaz('bildirimler.json', [...bil.values()].sort((a, b) => b.tarih.localeCompare(a.tarih) || b.no.localeCompare(a.no, 'tr', { numeric: true })));
writeFileSync(`${cikti}/rss.xml`, rss(akis, [...bil.values()], 'tr'));
writeFileSync(`${cikti}/rss-en.xml`, rss(akis, [...bil.values()], 'en'));
// Kayıt başına durağan sayfalar (site kökünde /cve/). Arşiv bozuksa durulur: yoksa eski sayfalar sessizce silinirdi.
const sayfaYolu = durumYolu.replace(/[^/]+$/, 'sayfalar.json');
let sayfalar: Sayfa[] = [];
try { sayfalar = JSON.parse(readFileSync(sayfaYolu, 'utf8')); } catch (e: any) { if (e.code !== 'ENOENT') throw e; }
sayfalar = sayfaGuncelle(sayfalar, h, new Set(akis.kayitlar.map((k) => k.id)), simdi);
const kok = `${cikti}/..`;
rmSync(`${kok}/cve`, { recursive: true, force: true });
mkdirSync(`${kok}/cve`, { recursive: true });
for (const s of sayfalar) writeFileSync(`${kok}/cve/${s.id}.html`, sayfaHtml(s));
writeFileSync(`${kok}/cve/index.html`, listeHtml(sayfalar));
writeFileSync(`${kok}/cve/404.html`, bulunamadi());
writeFileSync(`${kok}/sitemap.xml`, haritaXml(sayfalar));
console.log(`sayfa    ${sayfalar.length}`);
// Herkese açık API; biçimi ve sözü sunucu/bicim.ts içindedir.
const api = `${kok}/api/v1`;
rmSync(api, { recursive: true, force: true });
mkdirSync(`${api}/products`, { recursive: true });
const paketler = paketTablosu(Object.values(d.dagitim ?? {}).flat());
for (const [ad, v] of Object.entries(dosyalar(akis, dagitimlar(paketler)))) writeFileSync(`${api}/${ad}`, JSON.stringify(v));
kovalar(dizin.map((x) => B.ozet(h.get(x[0])!)), surumler, simdi, d.destek?.l).forEach((v, i) => writeFileSync(`${api}/products/${i}.json`, JSON.stringify(v)));
mkdirSync(`${api}/packages`, { recursive: true });
paketKovalari(paketler, simdi, d.destek?.l).forEach((v, i) => writeFileSync(`${api}/packages/${i}.json`, JSON.stringify(v)));
yaz('paketler.json', paketOzeti(paketler, new Set(dizin.map((x) => x[0]))));
yaz('zararli.json', d.zararli?.l ?? []);
yaz('destek.json', d.destek?.l ?? []);
const kutu: Record<string, Kayit>[] = Array.from({ length: DILIM_SAYISI }, () => ({}));
for (const k of secilen) kutu[dilim(k.id)][k.id] = { ...k, araliklar: undefined };
kutu.forEach((k, i) => yaz(`ayrinti/${i}.json`, k));
mkdirSync(durumYolu.replace(/[^/]+$/, '') || '.', { recursive: true });
writeFileSync(sayfaYolu, JSON.stringify(sayfalar));
writeFileSync(durumYolu, JSON.stringify({ ...d, kayitlar: [...h.values()], bildirimler: [...bil.values()] }));
const say = (s: string) => akis.kayitlar.filter((k) => k.oncelik === s).length;
console.log(`\nHavuz ${h.size}, dizin ${dizin.length}, akış ${akis.kayitlar.length} (hemen ${say('hemen')}, bu hafta ${say('hafta')}, planla ${say('planla')})`);
