"""Mağaza ekran görüntüleri ve tanıtım görseli: npm run topla && npm run site && python3 kaynak/magaza_gorselleri.py
"tablet" eklenirse yalnızca tablet görselleri üretilir, telefonunkilere dokunulmaz. Google Play'de aynı takım 7 ve 10 inç için kullanılır.
Görüntüler dist/ içindeki gerçek uygulamadan ve gerçek veriden alınır; Namaz Vakti ile aynı düzendedir."""
import base64, datetime, io, json, os, re, shutil, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
O = R + 'magaza/gorseller/'; H = '/tmp/yama-ham/'
TABLET = 'tablet' in sys.argv
HEDEF = (('google-play-tablet', 1440, 2560), ('app-store-ipad', 2064, 2752)) if TABLET else (('google-play', 1080, 1920), ('app-store', 1290, 2796))
for h_ in HEDEF: shutil.rmtree(O + h_[0], ignore_errors=True)
os.makedirs(H, exist_ok=True)
srv = subprocess.Popen(['python3', '-m', 'http.server', '8097', '-d', R + 'dist'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
# Durum çubuğundaki saat, ekrandaki "Güncellendi" saatinden az sonradır.
SAAT = time.strftime('%H:%M', time.gmtime(time.mktime(time.strptime(json.load(open(R + 'dist/veri/akis.json'))['uretim'][:16], '%Y-%m-%dT%H:%M')) - time.timezone + 3 * 3600 + 180))
# Saat verinin üretildiği ana sabitlenir; yoksa bekleyen veride "Veri eski olabilir" uyarısı görüntüye girer.
AN = time.strptime(json.load(open(R + 'dist/veri/akis.json'))['uretim'][:16], '%Y-%m-%dT%H:%M')
AN = datetime.datetime(*AN[:5], tzinfo=datetime.timezone.utc) + datetime.timedelta(minutes=3)
UST = 56 if TABLET else 150
KAYIT = 'CVE-2026-149566'; IZLE = {'openssh': '10.6', 'fortios': '7.2.4', 'postgresql': '14.2'}
T = {'tr': dict(ayar='İzlediklerim', bil='Bildirimler', paket='Paketler', oz='Haftalık özet', ara='Ürün, CVE veya satıcı ara', ne='Ne yapmalı?'),
     'en': dict(ayar='Watchlist', bil='Bulletins', paket='Packages', oz='Weekly summary', ara='Search product, CVE or vendor', ne='What to do')}
B = {'tr': ['Önce neyi yamalayacağını gör', 'Güne göre: kritik, yüksek, orta', 'Neden acil, hangi kaynağa göre?', 'Ne yapman gerektiğini öğren', 'Senin sürümün etkileniyor mu?', 'Haftanın özeti tek sayfada', 'Zararlı paketleri kontrol et', 'Koyu görünüm<br>Hesap açmadan kullan'],
     'en': ['See what to patch first', 'By day: critical, high, medium', 'Why it is urgent, and who says so', 'Know what to do next', 'Is your version affected?', 'The week on a single page', 'Check for malicious packages', 'Dark mode<br>No account needed']}
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
F = R + 'node_modules/@expo-google-fonts/readex-pro/'
font = f"@font-face{{font-family:R;font-weight:600;src:url(data:font/ttf;base64,{b64(F + '600SemiBold/ReadexPro_600SemiBold.ttf')})}}@font-face{{font-family:R;font-weight:400;src:url(data:font/ttf;base64,{b64(F + '400Regular/ReadexPro_400Regular.ttf')})}}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def ac(dil, izle=False, tema='light'):
        s = {'rol': 'hepsi', 'izlenen': ['OpenSSH', 'FortiOS', 'PostgreSQL'] if izle else [], 'surumler': IZLE if izle else {}, 'kartKapali': 1, 'settings': {'uyari': 'kapali', 'theme': tema, 'lang': dil}}
        c = b.new_context(viewport={'width': 820, 'height': 1440} if TABLET else {'width': 390, 'height': 790}, device_scale_factor=2 if TABLET else 3, color_scheme='light', timezone_id='Europe/Istanbul')
        c.add_init_script(f"localStorage.setItem('yamavakti.v1',{json.dumps(json.dumps(s))})")
        c.clock.set_fixed_time(AN)
        q = c.new_page(); q.on('pageerror', lambda e: print('HATA', e)); q.goto('http://localhost:8097'); q.get_by_test_id('satir').first.wait_for(); q.wait_for_timeout(900)
        return q
    def cek(q, ad):
        q.wait_for_timeout(500); im = Image.open(io.BytesIO(q.screenshot())).convert('RGB')
        ust = Image.new('RGB', (im.width, im.height + UST), im.getpixel((8, 3))); ust.paste(im, (0, UST)); ust.save(H + ad + '.png'); q.context.close()
    def kaydir(q, yazi, pay=20, tam=True):
        y = q.get_by_text(yazi, exact=tam).first.bounding_box()['y']; q.mouse.move(200, 500); q.mouse.wheel(0, y - pay)
    def kayda(q, d):
        q.get_by_placeholder(T[d]['ara']).fill(KAYIT); q.wait_for_timeout(500); q.get_by_test_id('satir').first.click(); q.get_by_text(T[d]['ne'], exact=True).wait_for(); q.wait_for_timeout(500)
    for d in ('tr', 'en'):
        t = T[d]; tus = lambda q, n: (q.get_by_role('button', name=n, exact=True).first.click(), q.wait_for_timeout(700))
        cek(ac(d), d + '0')
        q = ac(d); kaydir(q, 'Dün' if d == 'tr' else 'Yesterday', 24); cek(q, d + '1')
        q = ac(d); kayda(q, d); cek(q, d + '2')
        q = ac(d); kayda(q, d); kaydir(q, t['ne'], 24); cek(q, d + '3')
        q = ac(d, izle=True); tus(q, t['ayar']); q.wait_for_timeout(900); kaydir(q, 'Sürümüne göre' if d == 'tr' else 'For your versions', 2 if TABLET else 3, False); cek(q, d + '4')
        q = ac(d); tus(q, t['oz']); cek(q, d + '5')
        q = ac(d); tus(q, t['bil']); q.get_by_text(t['paket'], exact=True).click(); q.wait_for_timeout(700); q.locator('input').first.fill('baileys'); cek(q, d + '6')
        cek(ac(d, tema='dark'), d + '7')
    pg = b.new_page()
    for hedef, W, HH in HEDEF:
        for d in ('tr', 'en'):
            dr = f'{O}{hedef}/{d}/'; os.makedirs(dr)
            for i, bas in enumerate(B[d]):
                r_, g_, b_ = Image.open(H + d + str(i) + '.png').getpixel((8, 3)); ink = '#0F2A2E' if .3 * r_ + .59 * g_ + .11 * b_ > 140 else '#fff'
                pg.set_viewport_size({'width': W, 'height': HH}); pw = W * (.84 if TABLET else .76 if hedef == 'google-play' else .83); by = W * (.054 if TABLET else .068)
                pg.set_content(f"<style>{font}*{{box-sizing:border-box}}body{{margin:0;width:{W}px;height:{HH}px;background:{'#7A2A1C' if i == 2 else '#0B4E57'};overflow:hidden;font-family:R}}h1{{color:#fff;font-weight:600;font-size:{by}px;line-height:1.18;margin:0;height:{HH*(.13 if TABLET else .17 if hedef=='google-play' else .165)}px;padding:0 {W*.08}px;display:flex;align-items:center;justify-content:center;text-align:center;text-wrap:balance}}.t{{width:{pw}px;margin:0 auto;border:{W*(.016 if TABLET else .012)}px solid #06272C;border-radius:{W*(.04 if TABLET else .075)}px;overflow:hidden;position:relative;background:#06272C}}.t img{{width:100%;display:block}}.s{{position:absolute;top:{W*(.01 if TABLET else .02)}px;left:{W*(.03 if TABLET else .055)}px;font-size:{W*(.016 if TABLET else .031)}px;font-weight:600;color:{ink}}}</style><h1>{bas}</h1><div class=t><img src='data:image/png;base64,{b64(H + d + str(i) + '.png')}'><div class=s>{SAAT}</div></div>")
                pg.wait_for_timeout(250); pg.screenshot(path=f'{dr}{i + 1}.png')
    if TABLET: b.close(); srv.kill(); sys.exit()
    yama = re.search(r'<g id="yama">.*</g>\s*</svg>', open(R + 'kaynak/yama.svg').read(), re.S)[0]
    for d, (a, k) in {'tr': ('Yama Vakti', 'Hangi açık acil, seni etkiliyor mu, ne yapmalı?'), 'en': ('Patch Time', 'Which flaw is urgent, does it affect you, what to do')}.items():
        pg.set_viewport_size({'width': 1024, 'height': 500})
        pg.set_content(f"<style>{font}body{{margin:0;width:1024px;height:500px;overflow:hidden;font-family:R;background:#0B4E57;color:#fff}}svg{{position:absolute;right:20px;top:20px}}div{{position:absolute;left:64px;top:0;height:500px;width:470px;display:flex;flex-direction:column;justify-content:center}}h1{{font-size:78px;margin:0;line-height:1.1;font-weight:600;white-space:nowrap}}p{{font-size:31px;line-height:1.35;margin:18px 0 0;color:#BCE0E2}}</style><svg width=460 height=460 viewBox='0 0 512 512'>{yama}<div><h1>{a}</h1><p>{k}</p></div>")
        pg.wait_for_timeout(200); pg.screenshot(path=f'{O}google-play/{d}/tanitim-1024x500.png')
    b.close()
srv.kill()
Image.open(R + 'assets/icon.png').resize((512, 512), Image.LANCZOS).save(O + 'google-play/simge-512.png')
