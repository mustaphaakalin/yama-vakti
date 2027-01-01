import { kisaTarih, onda } from '../src/bicim';
import { STRINGS } from '../src/i18n';
import { rehberBul } from '../src/rehber';
import { SITE, sayfaliMi, siddetPuan } from '../src/suz';
import type { DagitimYama, Kayit, Neden, Seviye } from '../src/tur';
import { enYuksek } from '../src/oncelik';
import { duyuruAdres, olayTarihi, urunAdi, type Havuz } from './birlestir';
import { html } from './ileti';
import { guvenliUrl, kes } from './metin';

/**
 * Arama motorları için kayıt başına bir durağan Türkçe sayfa: /cve/CVE-2026-1234.
 * Sayfası olan kayıtlar: "Hemen", "Bu hafta" ve SGB'nin bildirdikleri. Havuz 21 günde boşalır; sayfaların verisi bu yüzden ayrı arşivde durur.
 */
export type Sayfa = {
  id: string; urun: string; baslik: string; aciklama: string; tarih: string; yayin: string;
  /** İçeriğin en son değiştiği gün; site haritasında ve sayfanın altında yazar. */
  degisti: string;
  /** Kayıt şu an uygulamanın listesinde mi; değilse "uygulamada aç" düğmesi boş aramaya götürürdü. */
  listede: boolean;
  cvss?: number; cvssKaynak?: string; oncelik: Seviye; nedenler: Neden[]; cwe: string[];
  son?: string; eylem?: string; cozum?: string; gecici?: string; uretici?: string;
  urunler: { ad: string; e: string[]; d: string[] }[];
  dagitim?: DagitimYama[];
  sgb: { no: string; baslik: string; url: string }[];
  kay: string[];
};
/** Cloudflare'in ücretsiz planı 20.000 dosyaya izin verir; kalanı uygulamanın kendi dosyalarına ayrılır. */
export const SAYFA_SINIRI = 19_000;
const t = STRINGS.tr;
const istismar = (s: Sayfa) => s.nedenler.some((n) => n === 'kev' || n === 'euvd');

/** "… Sanayi ve Ticaret A.Ş. Logo Pera" arama sonucunda sığmaz; unvanlı satıcıda ürünün kendi adı yeter. */
const unvansiz = (k: Kayit) => (/A\.\s?Ş\.|Şti\./.test(k.urunler[0]?.satici ?? '') && k.urunler[0].urun.length > 2 ? kes(k.urunler[0].urun, 70) : urunAdi(k));

const sayfaYap = (k: Kayit, listede: boolean): Omit<Sayfa, 'degisti'> => {
  const c = enYuksek(k);
  const ad = (u: { satici: string; urun: string }) => (u.urun.toLowerCase().startsWith(u.satici.toLowerCase()) ? u.urun : [u.satici, u.urun].filter(Boolean).join(' '));
  return {
    id: k.id, urun: unvansiz(k), baslik: k.baslik, aciklama: kes(k.aciklama, 1200), tarih: olayTarihi(k), yayin: k.yayin.slice(0, 10), listede,
    ...(c ? { cvss: c.puan, cvssKaynak: c.kaynak } : {}), oncelik: k.oncelik, nedenler: k.nedenler, cwe: k.cwe,
    ...(k.kev ? { son: k.kev.son, eylem: k.kev.eylem } : {}),
    ...(k.cozum ? { cozum: kes(k.cozum, 600) } : {}), ...(k.gecici ? { gecici: kes(k.gecici, 600) } : {}), ...(guvenliUrl(k.uretici) ? { uretici: k.uretici } : {}),
    urunler: [
      ...k.urunler.filter((u) => u.etkilenen.length || u.duzeltilen.length).map((u) => ({ ad: ad(u), e: u.etkilenen.slice(0, 8), d: u.duzeltilen.slice(0, 6) })),
      ...k.paketler.map((p) => ({ ad: `${p.ad} (${p.eko})`, e: p.aralik ? [p.aralik] : [], d: p.duzeltilen ? [p.duzeltilen] : [] })),
    ].slice(0, 12),
    ...(k.dagitim?.length ? { dagitim: k.dagitim } : {}),
    sgb: k.bildirimler.filter((b) => b.kaynak === 'sgb' && guvenliUrl(b.url)).map(({ no, baslik, url }) => ({ no, baslik, url })),
    kay: k.kaynaklar,
  };
};

/** Arşivi havuzla günceller ve sınıra indirir. Bir kez sayfası açılan kayıt, önceliği düşse de sayfasını korur. */
export function sayfaGuncelle(eski: Sayfa[], h: Havuz, akista: Set<string>, simdi: string, sinir = SAYFA_SINIRI): Sayfa[] {
  const bugun = simdi.slice(0, 10);
  const yeniSinir = new Date(Date.parse(simdi) - 14 * 864e5).toISOString().slice(0, 10);
  const m = new Map(eski.map((s) => [s.id, s]));
  for (const s of eski) {
    if (h.has(s.id)) continue;
    // Henüz pencereden çıkmaması gereken kayıt havuzda yoksa CVE geri çekilmiştir.
    if (s.tarih >= yeniSinir) m.delete(s.id);
    else if (s.listede) m.set(s.id, { ...s, listede: false });
  }
  for (const k of h.values()) {
    const e = m.get(k.id);
    if (!k.id.startsWith('CVE-') || (!e && !sayfaliMi(k))) continue;
    const y = sayfaYap(k, akista.has(k.id));
    const oz = (s: object) => JSON.stringify({ ...s, degisti: 0, listede: 0 });
    m.set(k.id, { ...y, degisti: e && oz(e) === oz({ ...y, degisti: 0 }) ? e.degisti : bugun });
  }
  // Saldırılarda kullanıldığı doğrulananlar en son silinir: onlar yıllar sonra da aranır.
  return [...m.values()].sort((a, b) => Number(istismar(b)) - Number(istismar(a)) || b.tarih.localeCompare(a.tarih) || a.id.localeCompare(b.id)).slice(0, sinir);
}

const STIL = 'body{font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;max-width:720px;margin:0 auto;padding:20px 18px 48px;line-height:1.6;color:#0F2A2E;background:#fff;overflow-wrap:anywhere}h1{font-size:1.6rem;line-height:1.25;margin:18px 0 6px}h2{font-size:1.15rem;margin:30px 0 6px}a{color:#0B5C66}.soluk{color:#526A6E;font-size:.92rem}.kutu{background:#E8F1F2;border-radius:16px;padding:14px 18px;margin:18px 0}.kutu p{margin:4px 0}.puan{font-size:1.5rem;font-weight:600}.kritik{color:#B42318}.yuksek{color:#8A4B00}.dugme{display:inline-block;background:#0B5C66;color:#fff;text-decoration:none;border-radius:999px;padding:12px 22px;font-weight:600}ul{padding-left:20px}li{margin:6px 0}@media(prefers-color-scheme:dark){body{color:#E6F0F1;background:#07191C}a{color:#8FD6DC}.soluk{color:#A3B8BB}.kutu{background:#12292D}.kritik{color:#FF9B8A}.yuksek{color:#F2C078}.dugme{background:#8FD6DC;color:#07191C}}';
const sayfa = (baslik: string, ozet: string, yol: string, govde: string) => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${html(baslik)}</title><meta name="description" content="${html(ozet)}"><link rel="canonical" href="${SITE}${yol}"><meta property="og:type" content="article"><meta property="og:site_name" content="Yama Vakti"><meta property="og:url" content="${SITE}${yol}"><meta property="og:title" content="${html(baslik)}"><meta property="og:description" content="${html(ozet)}"><meta property="og:image" content="${SITE}/paylasim.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/simge.svg"><link rel="apple-touch-icon" href="/simge-180.png"><style>${STIL}</style></head><body><nav><a href="/">Yama Vakti</a> · <a href="/cve/">Güvenlik açıkları</a></nav>
${govde}
</body></html>
`;
const a = (url: string, ad: string) => `<a href="${html(url)}" rel="noopener">${html(ad)}</a>`;
const paragraf = (s: string) => s.split('\n').filter(Boolean).map((x) => `<p>${html(x)}</p>`).join('');
const en = (s: string) => `<div lang="en">${paragraf(s)}</div>`;
const sinif = (p?: number) => (p === undefined ? '' : siddetPuan(p));

export function sayfaHtml(s: Sayfa): string {
  const puan = s.cvss === undefined ? null : `CVSS ${onda(s.cvss, 'tr')}`;
  const sid = s.cvss === undefined ? t.siddet.puansiz : t.siddet[siddetPuan(s.cvss)];
  const r = rehberBul(s.cwe, 'tr');
  const duz = s.urunler.filter((u) => u.d.length);
  const ozet = [
    `${s.urun} için ${s.id} güvenlik açığı`, puan ? `${puan} (${sid.toLocaleLowerCase('tr')})` : 'henüz puanlanmadı',
    istismar(s) ? 'saldırılarda kullanılıyor' : '', duz.length ? `düzeltilen sürüm: ${kes(duz[0].d.join(', '), 40)}` : '',
  ].filter(Boolean).join('; ');
  const cve = `https://www.cve.org/CVERecord?id=${s.id}`;
  const govde = `<h1>${html(s.urun)} güvenlik açığı: ${s.id}</h1>
<p lang="en">${html(s.baslik)}</p>
<div class="kutu"><p class="puan ${sinif(s.cvss)}">${puan ?? 'CVSS yok'} <span>· ${sid}</span></p>
<p><strong>${t.seviye[s.oncelik]}.</strong> ${t.seviyeAcik[s.oncelik]}</p><ul>${s.nedenler.map((n) => `<li>${html(t.neden[n])}</li>`).join('')}</ul>${s.son ? `<p>${html(t.due(kisaTarih(s.son, 'tr')))}. <span class="soluk">${html(t.dueNote)}</span></p>` : ''}</div>
${s.listede ? `<p><a class="dugme" href="/#${s.id}">Yama Vakti’nde aç</a></p>` : ''}
<h2>${t.whatToDo}</h2>
${duz.length ? `<p>${t.fixed}:</p><ul>${duz.map((u) => `<li>${html(u.ad)}: <strong>${html(u.d.join(', '))}</strong></li>`).join('')}</ul>` : s.cozum || s.dagitim ? '' : `<p>${t.noFix}</p>`}
${s.dagitim ? `<p>${t.distro}:</p><ul>${s.dagitim.map((x) => `<li>${html(`${x.d}, ${x.p}`)}: <strong>${html(x.s)}</strong> (${a(duyuruAdres(x.no), x.no)})</li>`).join('')}</ul><p class="soluk">${t.distroNote}</p>` : ''}
${s.cozum ? `<p class="soluk">${t.vendorFix}</p>${en(s.cozum)}` : ''}${s.gecici ? `<p class="soluk">${t.workaround}</p>${en(s.gecici)}` : ''}${s.eylem ? `<p class="soluk">${t.requiredAction} (İngilizce)</p>${en(s.eylem)}` : ''}
${r.ad ? `<p><strong>${html(r.ad)}:</strong> ${html(r.ne)}</p>` : ''}<ul><li><strong>Sistem ve ağ ekibi:</strong> ${html(r.isletme)}</li><li><strong>Yazılım ekibi:</strong> ${html(r.yazilim)}</li></ul><p class="soluk">${t.guideNote}</p>
${s.urunler.some((u) => u.e.length) ? `<h2>Etkilenen sürümler</h2><ul>${s.urunler.filter((u) => u.e.length).map((u) => `<li>${html(u.ad)}: ${html(u.e.join('; '))}</li>`).join('')}</ul>` : ''}
<h2>${t.description}</h2>${s.aciklama ? `<p class="soluk">${t.original}</p>${en(s.aciklama)}` : `<p>${t.noCveYet}</p>`}
<h2>${t.sources}</h2><ul>${s.sgb.map((b) => `<li>SGB: ${a(b.url, `${b.no}, ${b.baslik}`)}</li>`).join('')}<li>${a(cve, `CVE.org: ${s.id}`)}</li>${s.kay.includes('nvd') ? `<li>${a(`https://nvd.nist.gov/vuln/detail/${s.id}`, `NVD: ${s.id}`)}</li>` : ''}${s.kay.includes('kev') ? `<li>${a(`https://www.cisa.gov/known-exploited-vulnerabilities-catalog?field_cve=${s.id}`, 'CISA KEV')}</li>` : ''}${s.uretici ? `<li>${a(s.uretici, 'Üretici duyurusu')}</li>` : ''}</ul>
<p class="soluk">Yayımlandı: ${kisaTarih(s.yayin, 'tr')}. Bu sayfa en son ${kisaTarih(s.degisti, 'tr')} tarihinde değişti.${s.listede ? '' : ' Kayıt günlük listeden çıktığı için artık düzenli güncellenmez; son durum için CVE.org kaydına bak.'}</p>
<p class="soluk">${t.disclaimer} ${t.notOfficial.replace('; aşağıdaki kurumların', '; adı geçen kurumların')} <a href="/terms">${t.terms}</a> · <a href="/privacy">${t.privacy}</a></p>`;
  return sayfa(`${kes(s.urun, 50)} güvenlik açığı: ${s.id}${puan ? ` (${puan})` : ''}`, `${ozet}. Etkilenen sürümler, ne yapmalı ve kaynaklar.`, `/cve/${s.id}`, govde);
}
export function listeHtml(l: Sayfa[]): string {
  const son = [...l].sort((x, y) => y.tarih.localeCompare(x.tarih) || (y.cvss ?? 0) - (x.cvss ?? 0) || x.id.localeCompare(y.id)).slice(0, 500);
  const gun = new Map<string, Sayfa[]>();
  for (const s of son) gun.set(s.tarih, [...(gun.get(s.tarih) ?? []), s]);
  return sayfa('Güncel güvenlik açıkları (CVE) | Yama Vakti', 'Saldırılarda kullanılan, istismar ihtimali yüksek ve Siber Güvenlik Başkanlığı’nın bildirdiği güvenlik açıkları; puanları, etkilenen sürümleri ve ne yapılacağı.', '/cve/',
    `<h1>Güncel güvenlik açıkları</h1><p>Saldırılarda kullanılanlar, istismar ihtimali yüksek olanlar ve Siber Güvenlik Başkanlığı’nın bildirdikleri. Bütün kayıtlar ve süzgeçler uygulamada.</p><p><a class="dugme" href="/">Yama Vakti’ni aç</a></p>
${[...gun].map(([g, k]) => `<h2>${kisaTarih(g, 'tr')}</h2><ul>${k.map((s) => `<li><a href="/cve/${s.id}">${html(s.urun)}: ${s.id}</a><br><span class="soluk">${s.cvss === undefined ? 'CVSS yok' : `CVSS ${onda(s.cvss, 'tr')}, ${t.siddet[siddetPuan(s.cvss)].toLocaleLowerCase('tr')}`}${istismar(s) ? ', saldırılarda kullanılıyor' : ''}</span></li>`).join('')}</ul>`).join('\n')}
<p class="soluk">${t.disclaimer}</p>`);
}
export const bulunamadi = () => sayfa('Sayfa bulunamadı | Yama Vakti', 'Bu güvenlik açığının sayfası yok.', '/cve/', `<h1>Bu açığın sayfası yok</h1><p>Yalnızca öncelikli açıklara sayfa açıyoruz; eski sayfaların bir kısmı da zamanla kaldırılır. Aradığın kaydı numarasıyla ${a('https://www.cve.org', 'CVE.org')} üzerinde bulabilirsin.</p><p><a class="dugme" href="/">Yama Vakti’ni aç</a></p>`).replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">');
export const haritaXml = (l: Sayfa[]) => {
  const son = l.reduce((x, s) => (s.degisti > x ? s.degisti : x), '');
  const u = (yol: string, g?: string) => `<url><loc>${SITE}${yol}</loc>${g ? `<lastmod>${g}</lastmod>` : ''}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[u('/'), u('/cve/', son), u('/api'), u('/api-en'), ...[...l].sort((x, y) => x.id.localeCompare(y.id)).map((s) => u(`/cve/${s.id}`, s.degisti))].join('\n')}\n</urlset>\n`;
};
