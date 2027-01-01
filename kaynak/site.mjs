/**
 * Web sürümünü Cloudflare'e yüklenecek tek klasörde toplar: uygulama + gizlilik sayfaları + veri.
 *   npm run site             dist/ (site kökünde yayınlamak için)
 *   npm run site -- --goreli  aynı içerik, alt klasörde de çalışan göreli yollarla (önizleme)
 */
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
const goreli = process.argv.includes('--goreli');
const p = goreli ? './' : '/';
execSync('npx expo export --platform web --output-dir dist --clear', { stdio: 'inherit', env: { ...process.env, EXPO_PUBLIC_VERI_URL: `${p}veri` } });
cpSync('web', 'dist', { recursive: true });
if (!existsSync('dist/veri/akis.json')) console.warn('UYARI: web/veri yok; önce npm run topla');
// RSS adresi kısa olsun diye site köküne taşınır.
for (const f of ['rss.xml', 'rss-en.xml']) if (existsSync(`dist/veri/${f}`)) renameSync(`dist/veri/${f}`, `dist/${f}`);
let h = readFileSync('dist/index.html', 'utf8')
  .replace('<html lang="en">', '<html lang="tr">')
  .replace('<title>Yama Vakti</title>', `<title>Yama Vakti</title>\n    <meta name="description" content="CISA KEV, Siber Güvenlik Başkanlığı, CVE, NVD ve EPSS verisini tek listede birleştiren güvenlik açığı takibi. Türkçe ve İngilizce.">\n    <meta name="theme-color" content="#0B4E57">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="icon" type="image/svg+xml" href="/simge.svg">
    <link rel="apple-touch-icon" href="/simge-180.png">
    <link rel="alternate" type="application/rss+xml" title="Yama Vakti" href="https://yamavakti.com/rss.xml">
    <link rel="alternate" type="application/rss+xml" title="Patch Time" href="https://yamavakti.com/rss-en.xml">
    <link rel="canonical" href="https://yamavakti.com/">
    <meta property="og:url" content="https://yamavakti.com/">
    <meta property="og:type" content="website">
    <meta property="og:title" content="Yama Vakti: Güvenlik Açıkları">
    <meta property="og:description" content="Hangi açık acil, seni etkiliyor mu, ne yapmalı? On bir kaynak, tek liste.">
    <meta property="og:image" content="https://yamavakti.com/paylasim.png">
    <meta name="twitter:card" content="summary_large_image">`);
// Eski tarayıcılar .ico kullanır; yenileri sonra gelen vektör simgeyi seçer.
h = h.replace('<link rel="icon" href="/favicon.ico"/>', '').replace('<link rel="icon" type', '<link rel="icon" href="/favicon.ico" sizes="48x48">\n    <link rel="icon" type');
if (goreli) {
  h = h.replaceAll('href="/manifest', 'href="./manifest').replaceAll('href="/simge', 'href="./simge').replaceAll('src="/_expo', 'src="./_expo').replace('href="/favicon', 'href="./favicon');
  const k = 'dist/_expo/static/js/web/';
  for (const f of readdirSync(k)) writeFileSync(k + f, readFileSync(k + f, 'utf8').replaceAll('"/assets/', '"./assets/'));
}
// Betik çalıştırmayan arama robotları da kayıt sayfalarına ulaşabilsin.
h = h.replace(/<noscript>[\s\S]*?<\/noscript>/, '<noscript>Uygulama için JavaScript gerekir. <a href="/cve/">Güncel güvenlik açıkları</a></noscript>');
writeFileSync('dist/index.html', h);
