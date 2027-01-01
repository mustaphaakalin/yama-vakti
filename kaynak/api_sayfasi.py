"""API anlatım sayfalarını iki dilde yazar: python3 kaynak/api_sayfasi.py → web/api.html, web/api-en.html"""
import html, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/web/'
CSS = 'body{font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;max-width:760px;margin:0 auto;padding:24px 18px 64px;line-height:1.6;color:#0F2A2E;background:#fff}h1{font-size:1.7rem;line-height:1.2;margin-bottom:4px}h2{font-size:1.25rem;margin-top:40px;color:#0B5C66}h3{font-size:1.02rem;margin:26px 0 4px}a{color:#0B5C66}.meta{color:#526A6E;font-size:.9rem}pre{background:#E8F1F2;border-radius:12px;padding:14px;overflow-x:auto;font-size:.84rem;line-height:1.5}code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em;overflow-wrap:anywhere}pre code{font-size:1em;overflow-wrap:normal}table{border-collapse:collapse;width:100%;font-size:.93rem}td,th{text-align:left;vertical-align:top;padding:8px 10px 8px 0;border-bottom:1px solid #D5E2E3}.kay{overflow-x:auto}.alan td:first-child code,.genis code{overflow-wrap:normal;white-space:nowrap}.adres td:first-child{width:46%}.genis table{min-width:640px}.genis td:last-child code{white-space:normal}#dene{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}#dene[hidden]{display:none}#dene label{flex:1 1 150px;font-size:.9rem;color:#526A6E}#dene input{display:block;box-sizing:border-box;width:100%;margin-top:4px;padding:11px 12px;font:inherit;font-size:16px;color:#0F2A2E;background:#fff;border:1px solid #6E8A8E;border-radius:10px}#dene button{font:inherit;font-size:16px;font-weight:600;color:#fff;background:#0B5C66;border:0;border-radius:22px;padding:12px 26px;cursor:pointer}#dene :focus-visible{outline:3px solid #7FB9BF;outline-offset:2px}#sonuc:not(:empty){background:#E8F1F2;border-radius:12px;padding:2px 16px;margin:14px 0}#sonuc ul{padding-left:18px}#sonuc li{margin:10px 0;overflow-wrap:anywhere}.uyari{background:#FBEFE6;border-radius:12px;padding:12px 16px}'
U = 'https://yamavakti.com/api/v1'
c = lambda s: f'<code>{html.escape(s, quote=False)}</code>'
cl = lambda *l: ', '.join(map(c, l))
pre = lambda s: '<pre tabindex="0"><code>' + html.escape(s.strip('\n'), quote=False) + '</code></pre>'
bag = lambda s: f'<a href="{s}">{c(s)}</a>'
def dene(urun, surum, dugme):
    return f'<form id="dene" hidden><label>{urun}<input name="product" required minlength="2" maxlength="120" value="OpenSSH" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>{surum}<input name="version" required maxlength="60" value="10.6" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button>{dugme}</button></form><div id="sonuc" role="status"></div>'
def tab(bas, l):
    return f'<div class="kay {"genis" if len(bas) > 2 else "adres" if bas[0][:2] in ("Ad",) else "alan"}">' + '<table><tr>' + ''.join(f'<th>{b}</th>' for b in bas) + '</tr>' + ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in r) + '</tr>' for r in l) + '</table></div>'

ORNEK = '''{
  "id": "CVE-2026-149566",
  "title": "VMware vCenter sendmail authenticated command-injection vulnerability",
  "product": "VMware vCenter",
  "date": "2026-12-30",
  "priority": "now",
  "reasons": ["cisa_kev", "euvd_exploited", "cisa_ssvc_active", "cvss_7"],
  "exploited": true,
  "ransomware": false,
  "cvss": 7.2,
  "severity": "high",
  "epss": 0.022,
  "cisa_due_date": "2027-01-02",
  "fields": ["system"],
  "sources": ["cisa_kev", "euvd", "cve.org", "nvd", "epss"],
  "url": "https://yamavakti.com/#CVE-2026-149566"
}'''
DAGITIM = '''"distribution_fixes": [
  {
    "distribution": "Debian 12",
    "package": "linux",
    "fixed_version": "6.1.147-1",
    "requires_ubuntu_pro": false,
    "advisory": "DSA-5973-1",
    "url": "https://security-tracker.debian.org/tracker/DSA-5973-1",
    "source": "debian",
    "license": "CC-BY-4.0"
  }
]'''
WODLE = '''<wodle name="command">
  <disabled>no</disabled>
  <tag>yamavakti</tag>
  <command>/var/ossec/framework/python/bin/python3 /var/ossec/wodles/yamavakti-wazuh.py --products "linux,openssh,fortios"</command>
  <interval>1h</interval>
  <ignore_output>no</ignore_output>
  <run_on_start>yes</run_on_start>
  <timeout>60</timeout>
</wodle>'''
KURAL = '''<group name="yamavakti,">
  <rule id="100900" level="3">
    <decoded_as>json</decoded_as>
    <field name="yamavakti.id">\\.+</field>
    <description>Yama Vakti: $(yamavakti.id) $(yamavakti.product)</description>
  </rule>
  <rule id="100901" level="7">
    <if_sid>100900</if_sid>
    <field name="yamavakti.priority">^this_week$</field>
    <description>Yama Vakti, %s: $(yamavakti.id) $(yamavakti.product)</description>
  </rule>
  <rule id="100902" level="12">
    <if_sid>100900</if_sid>
    <field name="yamavakti.priority">^now$</field>
    <description>Yama Vakti, %s: $(yamavakti.id) $(yamavakti.product)</description>
  </rule>
</group>'''
KUR = '''curl -o /var/ossec/wodles/yamavakti-wazuh.py https://yamavakti.com/ornek/yamavakti-wazuh.py
chown root:wazuh /var/ossec/wodles/yamavakti-wazuh.py
chmod 750 /var/ossec/wodles/yamavakti-wazuh.py'''
GEREKCE = ('epss_50', 'epss_10', 'critical_poc', 'poc_automatable', 'critical_automatable', 'cvss_7')
INFINITY = 'https://grafana.com/grafana/plugins/yesoreyeram-infinity-datasource/'

TR = f'''<p>Yama Vakti’nin verisini kendi aracında kullanman için. Ücretsizdir; üyelik ve anahtar gerekmez. Cevaplar JSON’dur, veri 15 dakikada bir yenilenir.</p>
{pre(f'curl {U}/summary.json')}
<h2>Adresler</h2>
{tab(['Adres', 'Ne verir'], [
 [bag('/api/v1/summary.json'), 'Sayılar: kaç acil açık var, yedi gün içinde son tarihi dolan kaç açık var. İzleme araçları için.'],
 [bag('/api/v1/urgent.json'), '“Hemen” ve “Bu hafta” kayıtları. Çoğu iş için bu yeter.'],
 [bag('/api/v1/vulnerabilities.json'), 'Listedeki bütün kayıtlar (yaklaşık 2 MB).'],
 [c('/api/v1/cve/{id}'), 'Tek kaydın tamamı: etkilenen ve düzeltilen sürümler, çözüm, geçici önlem, Debian ve Ubuntu paketleri, duyurular.'],
 [c('/api/v1/check?product=…&version=…'), 'Bu sürüm etkileniyor mu, üretici desteği ne zaman bitiyor?'],
 [bag('/api/v1/index.json'), 'Adresler ve kaynakların durumu.']])}
<h2 id="check">Etkileniyor muyum?</h2>
{dene('Ürün', 'Sürüm', 'Dene')}
{pre(f'curl "{U}/check?product=OpenSSH&version=10.6"')}
<p>Ürün adı CVE kaydında geçtiği gibi yazılır; büyük-küçük harf fark etmez. Üç sonuç vardır: {c('affected')} (etkileniyor), {c('unknown')} (belirlenemedi) ve {c('not_affected')} (etkilenmiyor; yalnızca sayısı verilir). Etkilenen kayıttaki {c('first_unaffected_version')}, etkilenmeyen ilk sürümdür. En fazla 200 kayıt listelenir, sayılar tamdır; liste kesildiyse {c('truncated')} {c('true')} olur.</p>
<p>{c('support')}, sürümün üretici desteğidir: {c('end_date')} bittiği veya biteceği gün, {c('ended')} bitip bitmediği. Örneğin PostgreSQL 14.5 ile dene. Tarihler <a href="https://endoflife.date">endoflife.date</a>’ten gelir; ücretli uzatılmış destek hesaba katılmaz. Ürün veya sürüm orada yoksa {c('null')} olur.</p>
<div class="uyari"><strong>Boş sonuç “güvendesin” demek değildir.</strong> Yalnızca son 14 günün kayıtlarına ve son 45 günde saldırılarda kullanılanlara bakılır. Dağıtımların (Red Hat, Debian, Ubuntu) eski sürüme taşıdığı yamalar hesaba katılmaz. Bütün sistemini taramak için bir zafiyet tarayıcısı kullan.</div>
<h2>Bir kayıt</h2>
{pre(ORNEK)}
{tab(['Alan', 'Anlamı'], [
 [c('priority'), f'{c("now")} hemen, {c("this_week")} bu hafta, {c("plan")} planla, {c("not_urgent")} acil değil'],
 [c('reasons'), f'Önceliğin gerekçeleri. Saldırılarda kullanılıyor: {cl("cisa_kev", "euvd_exploited", "cisa_ssvc_active")}. Fidye yazılımında kullanıldı: {c("ransomware")}. Siber Güvenlik Başkanlığı bildirdi: {c("sgb_bulletin")}. Eşikler: {cl(*GEREKCE)}. Öbürleri: {cl("not_scored", "below_thresholds")}.'],
 [c('date'), 'Açığın gündeme geldiği gün: yayımlanma veya CISA kataloğuna giriş'],
 [c('epss'), '30 günde istismar ihtimali, 0 ile 1 arası'],
 [c('cisa_due_date'), 'CISA’nın yama son tarihi; ABD federal kurumlarını bağlar'],
 [c('fields'), cl('system', 'software', 'network', 'hardware')],
 [c('null'), 'Bilinmiyor']])}
<p>Tek kayıtta ({c('/cve/{id}')}) ayrıca {c('distribution_fixes')} vardır: açığın hangi Debian ve Ubuntu sürümünde, hangi pakette kapandığı. {c('requires_ubuntu_pro')} {c('true')} ise yama Ubuntu Pro aboneliği ister. Yalnızca yakın tarihli duyurular ve başlıca paketler yazar; liste boşsa etkilenmediği anlamına gelmez.</p>
{pre(DAGITIM)}
<h2>Wazuh</h2>
<p>Yeni bir acil açık çıkınca Wazuh’ta uyarı oluşur. Wazuh 4.x içindir; 5.x’in kural biçimi farklıdır.</p>
<h3>1. Betiği yönetici sunucuya indir</h3>
{pre(KUR)}
<p>Çalıştırmadan önce <a href="/ornek/yamavakti-wazuh.py">içine bak</a>; kısa, tek dosyadır.</p>
<h3>2. {c('/var/ossec/etc/ossec.conf')} içine ekle</h3>
{pre(WODLE)}
<p>{c('--products')} kısmına kendi ürünlerini yaz. Silersen bütün acil kayıtlar gelir.</p>
<h3>3. {c('/var/ossec/etc/rules/yamavakti_rules.xml')} dosyasını oluştur</h3>
{pre(KURAL % ('bu hafta', 'hemen'))}
<p>Bu kural numaralarını zaten kullanıyorsan değiştir, sonra {c('systemctl restart wazuh-manager')} ile yeniden başlat.</p>
<h2>Grafana</h2>
<p>Grafana’nın <a href="{INFINITY}">Infinity</a> veri kaynağını kur. Yeni panelde Type: JSON, Parser: Frontend, Source: URL seç.</p>
{tab(['Panel', 'URL', 'Rows/Root', 'Sütunlar'], [
 ['Acil açık tablosu', c(U + '/urgent.json'), c('items'), cl('id', 'product', 'priority', 'cvss', 'cisa_due_date')],
 ['Sayı kutusu', c(U + '/summary.json'), 'boş', cl('now', 'this_week', 'cisa_due_7_days')]])}
<h2>Zabbix</h2>
<p>“HTTP agent” türünde bir öğe oluştur: URL {c(U + '/summary.json')}, aralık {c('15m')}, tür “Text”. Her sayı için ona bağlı (dependent) bir öğe aç ve ön işlemeye JSONPath ekle: {c('$.now')}, {c('$.new_now_24h')} veya {c('$.cisa_due_7_days')}. Örneğin {c('$.new_now_24h')} 0’dan büyük olunca tetikleyici çalışsın.</p>
<h2>Kurallar</h2>
<ul><li><strong>Sıklık:</strong> 15 dakikada birden sık isteme, veri daha sık değişmez. {c('/cve/')} ve {c('/check')} bütün kullanıcılar için günde toplam 100.000 istekle sınırlıdır; dolunca hata döner. Çok sayıda ürün soracaksan {c('vulnerabilities.json')} dosyasını indir.</li><li><strong>Değişmezlik:</strong> v1’e yeni alan eklenebilir; var olan alan silinmez ve anlamı değişmez.</li><li><strong>Kaynak göster:</strong> veriyi yayımlarsan yamavakti.com’a ve kaydın {c('sources')} alanındaki kaynaklara bağlantı ver. Kaynakların kendi koşulları geçerlidir. Ubuntu’dan gelen {c('distribution_fixes')} satırları CC BY-SA 4.0 lisanslıdır: yeniden yayımlarsan aynı lisansı kullan.</li><li><strong>Gizlilik:</strong> sorguladığın ürün ve sürümü kaydetmeyiz. <a href="/privacy">Gizlilik politikası</a></li><li><strong>Garanti yok:</strong> bilgi otomatik derlenir; karar vermeden kaynağın aslına bak. <a href="/terms">Kullanım koşulları</a></li></ul>
<p>Soru ve öneri için adresimiz <a href="/privacy">gizlilik politikasında</a>.</p>'''

EN = f'''<p>Use the data of Patch Time (Yama Vakti in Turkish) in your own tools. Free, with no account or key. Responses are JSON and the data is refreshed every 15 minutes.</p>
{pre(f'curl {U}/summary.json')}
<h2>Addresses</h2>
{tab(['Address', 'What it returns'], [
 [bag('/api/v1/summary.json'), 'Counts: how many flaws are urgent, how many deadlines fall within seven days. For monitoring tools.'],
 [bag('/api/v1/urgent.json'), 'The “Now” and “This week” records. Enough for most uses.'],
 [bag('/api/v1/vulnerabilities.json'), 'Every record on the list (about 2 MB).'],
 [c('/api/v1/cve/{id}'), 'One full record: affected and fixed versions, solution, workaround, Debian and Ubuntu packages, advisories.'],
 [c('/api/v1/check?product=…&version=…'), 'Is this version affected, and when does vendor support end?'],
 [bag('/api/v1/index.json'), 'The addresses and the state of the sources.']])}
<h2 id="check">Am I affected?</h2>
{dene('Product', 'Version', 'Try it')}
{pre(f'curl "{U}/check?product=OpenSSH&version=10.6"')}
<p>Write the product name as it appears in CVE records; upper and lower case do not matter. There are three results: {c('affected')}, {c('unknown')} and {c('not_affected')} (count only). On an affected record, {c('first_unaffected_version')} is the first version without the flaw. At most 200 records are listed while the counts are complete; {c('truncated')} is {c('true')} when the list is cut.</p>
<p>{c('support')} is the vendor support of that version: {c('end_date')} is the day it ends or ended, {c('ended')} whether it is over. Try PostgreSQL 14.5, for example. Dates come from <a href="https://endoflife.date">endoflife.date</a>; paid extended support is not considered. It is {c('null')} when the product or version is not listed there.</p>
<div class="uyari"><strong>An empty result does not mean you are safe.</strong> Only records from the last 14 days, and flaws exploited in the last 45 days, are checked. Fixes that distributions (Red Hat, Debian, Ubuntu) backport to older versions are not taken into account. Use a vulnerability scanner to check your whole system.</div>
<h2>A record</h2>
{pre(ORNEK)}
{tab(['Field', 'Meaning'], [
 [c('priority'), cl('now', 'this_week', 'plan', 'not_urgent')],
 [c('reasons'), f'Why it has that priority. Used in attacks: {cl("cisa_kev", "euvd_exploited", "cisa_ssvc_active")}. Used by ransomware: {c("ransomware")}. Reported by Türkiye’s Cyber Security Presidency: {c("sgb_bulletin")}. Thresholds: {cl(*GEREKCE)}. Others: {cl("not_scored", "below_thresholds")}.'],
 [c('date'), 'The day the flaw became news: publication or entry into the CISA catalog'],
 [c('epss'), 'Chance of exploitation within 30 days, from 0 to 1'],
 [c('cisa_due_date'), 'CISA’s patch deadline; binding for US federal agencies'],
 [c('fields'), cl('system', 'software', 'network', 'hardware')],
 [c('null'), 'Not known']])}
<p>A single record ({c('/cve/{id}')}) also has {c('distribution_fixes')}: the Debian and Ubuntu releases and packages in which the flaw is fixed. When {c('requires_ubuntu_pro')} is {c('true')}, the patch needs an Ubuntu Pro subscription. Only recent notices and the main packages are listed; an empty list does not mean unaffected.</p>
{pre(DAGITIM)}
<h2>Wazuh</h2>
<p>Raises a Wazuh alert when a new urgent flaw appears. For Wazuh 4.x; version 5.x uses a different rule format.</p>
<h3>1. Download the script to the manager</h3>
{pre(KUR)}
<p><a href="/ornek/yamavakti-wazuh.py">Read it</a> before you run it; it is one short file.</p>
<h3>2. Add this to {c('/var/ossec/etc/ossec.conf')}</h3>
{pre(WODLE)}
<p>Put your own products in {c('--products')}. Without it, every urgent record is sent.</p>
<h3>3. Create {c('/var/ossec/etc/rules/yamavakti_rules.xml')}</h3>
{pre(KURAL % ('this week', 'now'))}
<p>Change the rule numbers if you already use them, then restart with {c('systemctl restart wazuh-manager')}.</p>
<h2>Grafana</h2>
<p>Install Grafana’s <a href="{INFINITY}">Infinity</a> data source. In a new panel choose Type: JSON, Parser: Frontend, Source: URL.</p>
{tab(['Panel', 'URL', 'Rows/Root', 'Columns'], [
 ['Urgent flaws table', c(U + '/urgent.json'), c('items'), cl('id', 'product', 'priority', 'cvss', 'cisa_due_date')],
 ['Number', c(U + '/summary.json'), 'empty', cl('now', 'this_week', 'cisa_due_7_days')]])}
<h2>Zabbix</h2>
<p>Create an item of type “HTTP agent”: URL {c(U + '/summary.json')}, interval {c('15m')}, type “Text”. For each number add a dependent item with a JSONPath preprocessing step: {c('$.now')}, {c('$.new_now_24h')} or {c('$.cisa_due_7_days')}. For example, trigger when {c('$.new_now_24h')} is above 0.</p>
<h2>Rules</h2>
<ul><li><strong>Frequency:</strong> do not ask more often than every 15 minutes; the data does not change faster. {c('/cve/')} and {c('/check')} share 100,000 requests a day across all users and return an error after that. To check many products, download {c('vulnerabilities.json')}.</li><li><strong>Stability:</strong> new fields may be added to v1; existing fields are not removed and keep their meaning.</li><li><strong>Attribution:</strong> if you publish the data, link to yamavakti.com and to the sources in the record’s {c('sources')} field. The sources’ own terms apply. The {c('distribution_fixes')} rows from Ubuntu are licensed under CC BY-SA 4.0: use the same license if you republish them.</li><li><strong>Privacy:</strong> we do not record the product and version you ask about. <a href="/privacy-en">Privacy policy</a></li><li><strong>No warranty:</strong> information is compiled automatically; check the original source before you decide. <a href="/terms-en">Terms of use</a></li></ul>
<p>Our address for questions and suggestions is in the <a href="/privacy-en">privacy policy</a>.</p>'''

def yaz(dil, yol, baslik, acik, oyol, obur, govde):
    odil = 'en' if dil == 'tr' else 'tr'
    open(R + yol + '.html', 'w', encoding='utf-8').write(f'<!DOCTYPE html><html lang="{dil}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{baslik}</title><meta name="description" content="{acik}"><link rel="canonical" href="https://yamavakti.com/{yol}"><link rel="alternate" hreflang="tr" href="https://yamavakti.com/api"><link rel="alternate" hreflang="en" href="https://yamavakti.com/api-en"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/simge.svg"><link rel="apple-touch-icon" href="/simge-180.png"><style>{CSS}</style></head><body><h1>{baslik}</h1><p class="meta"><a href="/{oyol}" lang="{odil}">{obur}</a> · <a href="/">yamavakti.com</a></p>\n{govde}\n<script src="/ornek/dene.js" defer></script>\n</body></html>\n')

yaz('tr', 'api', 'Yama Vakti API', 'Güvenlik açığı verisini kendi aracında kullan: ücretsiz JSON API, Wazuh, Grafana ve Zabbix örnekleri.', 'api-en', 'English', TR)
yaz('en', 'api-en', 'Patch Time API', 'Use the vulnerability data in your own tools: a free JSON API with Wazuh, Grafana and Zabbix examples.', 'api', 'Türkçe', EN)
