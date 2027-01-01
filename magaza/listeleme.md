# Mağaza bilgileri

Sınırlar: ad 30, alt başlık 30, kısa açıklama 80, anahtar kelimeler 100 karakter.

## Türkçe

- **Mağaza adı:** Yama Vakti: Güvenlik Açıkları
- **Telefondaki ad:** Yama Vakti
- **Alt başlık (App Store):** CVE, CISA KEV ve SGB takibi
- **Kısa açıklama (Google Play):** Hangi açık acil, seni etkiliyor mu, ne yapmalı? On bir kaynak, tek liste.
- **Anahtar kelimeler (App Store):** siber güvenlik,zafiyet,cve,cvss,kev,yama,açık,nvd,epss,sgb,usom,soc,sızma,fidye,bilişim

### Uzun açıklama

Yama Vakti, yeni çıkan güvenlik açıklarını on bir açık kaynaktan toplar, aynı açığı tek kayıtta birleştirir ve hangisinin acil olduğunu gerekçesiyle gösterir.

ÖNCE NEYİ YAMALAMALI?
• Saldırılarda kullanıldığı doğrulanan açıklar öne çıkar
• CISA'nın verdiği son tarihler, 14 günlük süre çizgisinde
• Güne göre liste; gün içinde kritik, yüksek ve orta
• Her kayıtta CVSS puanı, istismar ihtimali (EPSS) ve kaynaklar

BENİ ETKİLİYOR MU?
• Ürününü ve sürümünü yaz; CVE kaydına göre etkilenip etkilenmediğini gör
• Etkilenmeyen ilk sürümü öğren
• Emin olunamayan durumda uygulama bunu açıkça söyler
• Debian veya Ubuntu paketinin sürümünü yaz: yamalı mı, hangi sürüme güncellemelisin?
• İnternete açık ürünlerini işaretle, açıkları öne çıksın
• Tara, sonucu sakla ve öncekiyle karşılaştır
• Sürümünün üretici desteği bittiyse haberin olur

HERKES İÇİN
• Sistem, yazılım, kütüphane, ağ ve donanım için ayrı süzgeç ve öneri
• Siber Güvenlik Başkanlığı bildirimleri Türkçe
• Endüstriyel sistem ve tıbbi cihaz uyarıları
• İçine zararlı kod konmuş yazılım paketleri
• Haftalık özet

GİZLİLİK
• Hesap açman gerekmez
• İzleme listen, tarama geçmişin ve ayarların yalnızca telefonunda durur

KAYNAKLAR
• CISA KEV: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
• CISA ICS: https://www.cisa.gov/news-events/cybersecurity-advisories
• Siber Güvenlik Başkanlığı: https://siberguvenlik.gov.tr
• NVD: https://nvd.nist.gov
• CVE: https://www.cve.org
• EPSS: https://www.first.org/epss
• EUVD: https://euvd.enisa.europa.eu
• GitHub Advisory: https://github.com/advisories
• Red Hat: https://access.redhat.com/security
• Debian: https://www.debian.org/security
• Ubuntu: https://ubuntu.com/security/notices
• Destek tarihleri: https://endoflife.date

Yama Vakti bağımsız bir uygulamadır, bu kurumların resmî uygulaması değildir. Bilgiler otomatik derlenir; eksik, geç veya hatalı olabilir. Karar vermeden önce kaynağın aslını incele. Bu ürün NVD API'sini kullanır ancak NVD tarafından onaylanmamıştır.

## English

- **Store name:** Patch Time: CVE & KEV Alerts
- **Name on the phone:** Patch Time
- **Subtitle (App Store):** Know what to patch first
- **Short description (Google Play):** Which flaw is urgent, does it affect you, what to do. Eleven sources, one list.
- **Keywords (App Store):** cybersecurity,vulnerability,cvss,cisa,nvd,epss,exploit,security,infosec,soc,sysadmin,zero day

### Full description

Patch Time gathers new security vulnerabilities from eleven open sources, merges duplicates into one record, and shows which ones are urgent and why.

WHAT SHOULD YOU PATCH FIRST?
• Flaws confirmed as used in attacks stand out
• CISA deadlines on a 14-day timeline
• A list by day, with critical, high and medium within each day
• CVSS score, chance of exploitation (EPSS) and sources on every record

DOES IT AFFECT YOU?
• Enter your product and version to check it against the CVE record
• See the first unaffected version
• When the data is not clear enough, the app says so
• Enter a Debian or Ubuntu package version: is it patched, and what should you update to?
• Mark internet-facing products to move their flaws up
• Scan, keep the result and compare it with the previous one
• See when vendor support for your version ends

FOR EVERY TEAM
• Separate filters and advice for systems, software, libraries, network and hardware
• Alerts for industrial systems and medical devices
• Software packages found to contain malicious code
• Weekly summary
• Bulletins from Türkiye's Cyber Security Presidency, in Turkish

PRIVACY
• No account needed
• Your watchlist, scan history and settings stay on your phone

SOURCES
• CISA KEV: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
• CISA ICS: https://www.cisa.gov/news-events/cybersecurity-advisories
• Türkiye's Cyber Security Presidency: https://siberguvenlik.gov.tr
• NVD: https://nvd.nist.gov
• CVE: https://www.cve.org
• EPSS: https://www.first.org/epss
• EUVD: https://euvd.enisa.europa.eu
• GitHub Advisory: https://github.com/advisories
• Red Hat: https://access.redhat.com/security
• Debian: https://www.debian.org/security
• Ubuntu: https://ubuntu.com/security/notices
• Support dates: https://endoflife.date

Patch Time is independent and is not an official app of these organizations. Information is compiled automatically and may be incomplete, late or wrong. Check the original source before you decide. This product uses the NVD API but is not endorsed or certified by the NVD.

## Kimlik ve beyanlar

- Uygulama kimliği `com.mustafaakalin.yamavakti`; ilk yayından sonra değişmez. İki dilde aynı uygulamadır, yalnızca görünen ad değişir.
- Kategori: Araçlar (Google Play), Utilities (App Store)
- Gizlilik: https://yamavakti.com/privacy (İngilizcesi `/privacy-en`)
- Veri beyanı Namaz Vakti 1.4.1 ile aynıdır: yalnızca Expo güncelleme denetiminin teknik bilgileri
- İzin: bildirim (isteğe bağlı)
- Simge `kaynak/yama.svg`; bütün boylar `python3 kaynak/simge.py`. Telegram resmi: `magaza/telegram.png`
- Görseller: `magaza/gorseller/` (Google Play ve App Store, iki dilde); üretimi `python3 kaynak/magaza_gorselleri.py`
