"""kaynak/yama.svg dosyasından bütün simge boylarını üretir: python3 kaynak/simge.py"""
import io, os, re
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
ham = open(R + 'kaynak/yama.svg').read()
yama = re.search(r'<g id="yama">.*</g>\s*</svg>', ham, re.S)[0].replace('</svg>', '')
zemin = '<rect width="512" height="512" fill="#0B4E57"/>'
def svg(o, z=True, c=True, boy=1024, ic=yama):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{boy}" height="{boy}" viewBox="0 0 512 512">{zemin if z else ""}' + (f'<g transform="translate(256 256) scale({o}) translate(-256 -256)">{ic}</g>' if c else '') + '</svg>'
# tek renkli simge: kalkan dolu, çatlak ile yama boşluk, dikişler dolu
beyaz = yama.replace('#0B4E57', '#000').replace('#FF7A5C', '#000').replace('#FFF4EC', '#fff')
os.makedirs(R + 'magaza', exist_ok=True)
D = {'icon': svg(1), 'telegram': svg(1.06), 'favicon': svg(1.15, boy=96), 'android-icon-foreground': svg(.82, z=False), 'android-icon-background': svg(1, c=False), 'splash-icon': svg(1.1, z=False, boy=512), 'bildirim': svg(1.25, z=False, boy=96, ic=beyaz), 'android-icon-monochrome': svg(.82, z=False, ic=beyaz)}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n, s in D.items():
        w = int(re.search(r'width="(\d+)"', s)[1])
        g = b.new_page(viewport={'width': w, 'height': w})
        g.set_content('<style>body{margin:0;background:transparent}svg{display:block}</style>' + s)
        im = Image.open(io.BytesIO(g.screenshot(omit_background=True)))
        if n in ('icon', 'telegram', 'favicon', 'android-icon-background'): im = im.convert('RGB')
        if n in ('bildirim', 'android-icon-monochrome'):  # siyah yüzeyler boşluk olur
            a = ImageChops.multiply(im.getchannel('A'), im.convert('RGB').convert('L'))
            im = Image.new('RGBA', im.size, (255, 255, 255, 0)); im.putalpha(a)
        im.save(f'{R}magaza/telegram.png' if n == 'telegram' else f'{R}assets/{n}.png')
    # Bağlantı paylaşılınca görünen resim
    g = b.new_page(viewport={'width': 1200, 'height': 630})
    g.set_content('<style>body{margin:0;background:#0B4E57;color:#fff;display:flex;align-items:center;gap:56px;height:630px;padding:0 84px;box-sizing:border-box;font-family:Inter,sans-serif}h1{font-size:92px;margin:0;line-height:1.05}p{font-size:37px;line-height:1.35;margin:22px 0 0;color:#BCE0E2}svg{flex:none}</style>' + svg(1.15, z=False, boy=380) + '<div><h1>Yama Vakti</h1><p>Hangi açık acil, seni etkiliyor mu, ne yapmalı?</p></div>')
    g.screenshot(path=R + 'web/paylasim.png')
    b.close()
# Sekme ve sık kullanılanlar simgesi: köşeleri yuvarlak, her boyda keskin
open(R + 'web/simge.svg', 'w').write(svg(1.15, boy=512).replace('<rect width="512" height="512"', '<rect width="512" height="512" rx="96"'))
for n in (180, 192, 512):
    Image.open(R + 'assets/icon.png').resize((n, n), Image.LANCZOS).save(f'{R}web/simge-{n}.png')
