# Yama Vakti

Güncel güvenlik açıklarını on bir açık kaynaktan toplayıp CVE başına tek kayıtta gösterir: kime, ne kadar acil, neden ve hangi kaynağa göre.
iPhone, Android ve web için tek kod (Expo SDK 58, React Native, TypeScript). Türkçe ve İngilizce. Düzeni Namaz Vakti ile aynıdır.
Hesap yoktur. İzleme listesi, tarama geçmişi ve ayarlar yalnızca cihazda durur; eşleştirme cihazda yapılır.

## Nasıl çalışıyor

    kaynaklar → toplayici/ (GitHub Actions, 15 dakikada bir) → statik JSON → Cloudflare → uygulama ve web sitesi

- `toplayici/kaynaklar/`: her kaynak için bir dosya. Biri düşerse öbürleri sürer; durumu uygulamada "Kaynaklar ve yöntem" sayfasında görünür.
- `toplayici/birlestir.ts`: tekilleştirme. Anahtar CVE numarasıdır; CVE'si olmayan GitHub bildirimi kendi numarasıyla durur, CVE alınca birleşir.
- `src/oncelik.ts`: öncelik kuralları (Hemen, Bu hafta, Planla, Acil değil). Gizli puan yoktur.
- `toplayici/sayfa.ts`: Hemen, Bu hafta ve SGB kayıtlarına arama motorları için durağan sayfa (`/cve/`).
- `src/rol.ts`: Sistem, Yazılım, Kütüphaneler, Ağ, Donanım ayrımının sözlüğü. Kütüphaneler (npm, PyPI, Maven…) Yazılım'ın içindeki dar alandır; kayıt ikisinde de durur. Alanı belirlenemeyen kayıt "Tümü"nde durur; saldırılarda kullanılıyorsa her alanda görünür.
- `src/surum.ts`: "FortiOS 7.4.3 etkileniyor mu?" karşılaştırması. Yapay zekâ yoktur; emin olunamayan durumda "belirlenemedi" der.
- `src/dagitim.ts`: Debian ve Ubuntu paket sürümü. dpkg'nin karşılaştırma kuralı, duyurulardan paket tablosu ve "yamalı / şu sürüme güncelle / belirlenemedi" sonucu. Paket dağıtımın deposundan gelmiş görünmüyorsa "yamalı" denmez.
- `src/destek.ts`: izlenen sürümün üretici desteği bitti mi. Ürün adı ve sürüm dalı kesin tutmuyorsa sessiz kalır.
- `src/hukum.ts`: bildirimde susturma. Yalnızca sürümü kesin "etkilenmiyor" çıkan kayıt haber verilmez. İnternete açık işaretli ürünün önceliğini de bir basamak yükseltir ("Hemen"e yükseltmez; yalnızca yerel açıkta ve etkilenmeyen üründe yükseltmez).
- `src/gecmis.ts`, `src/Tarama.tsx`: İzlediklerim'in taranması, son 30 sonuç ve öncekiyle fark. Yalnızca cihazda durur.
- `src/paketler.ts`: mesleğe göre hazır izleme listeleri; adlar CVE kayıtlarındaki yazılışa göre seçilir.
- `src/ozet.ts`: haftalık özet; uygulamada son 7 gün, Telegram'da pazartesi 09:00'dan sonra biten hafta. Günlük özet her akşam 20:00'den sonraki ilk çalışmada, önceki özetten bu yana girenlerle gider.
- `src/rehber.ts`: açık türüne göre genel öneriler (iki dilde). Kaynaklardan alınmaz.
- `src/i18n.ts`: bütün metinler. Yeni metin iki dilde birlikte yazılmalı; eksik olursa derleme durur.
- Uygulama kaynak sitelere bağlanmaz, yalnızca kendi `/veri` klasörümüzden okur.

| Kaynak | Ne için | Nasıl |
| --- | --- | --- |
| CISA KEV | istismar edilenler, son tarih | JSON; yedeği CISA'nın GitHub deposu |
| Siber Güvenlik Başkanlığı | Türkçe bildirimler, yerli ürünler | `siberguvenlik.gov.tr/api/incident/index` |
| CVE.org | asıl kayıt, sürümler, üreticinin çözüm metni, CISA SSVC | cvelistV5 değişiklik günlüğü |
| NVD | NIST'in puanı ve CWE | API 2.0 |
| EPSS | 30 günlük istismar ihtimali | günlük CSV |
| EUVD | AB'nin istismar kayıtları | JSON; kataloğun tamamı altı saatte bir |
| GitHub Advisory | paket, düzeltilen sürüm, zararlı paketler | REST API |
| Red Hat | CVE'yi kapatan RHSA güncellemesi | Security Data API (CC BY 4.0) |
| Debian | açığı kapatan paket (DSA, DLA) | OSV.dev deposu (CC BY 4.0) |
| Ubuntu | açığı kapatan paket (USN) | OSV.dev deposu (CC BY-SA 4.0; bu alanlar bizde de aynı lisansla) |
| endoflife.date | sürümlerin destek bitiş tarihi | API v1 (MIT), günde bir |
| CISA ICS | endüstriyel ve tıbbi cihazlar | CSAF, CISA'nın GitHub deposu |

Microsoft, Cisco ve Fortinet'in kendi beslemeleri kullanılmaz: koşulları yeniden yayına izin vermiyor. Çözüm metni ve duyuru bağlantısı, üreticinin CVE kaydına yazdığından alınır.

## API

Herkese açık, anahtarsız: `/api/v1`. Anlatım `web/api.html` ve `web/api-en.html` (`python3 kaynak/api_sayfasi.py` üretir).

- `sunucu/bicim.ts`: biçim ve alan adları. v1'den alan silinmez, anlamı değişmez; `/veri` bu söze dahil değildir.
- `summary.json`, `urgent.json`, `vulnerabilities.json`: durağan dosya, toplayıcı yazar.
- `sunucu/api.ts`: sitenin tek sunucu kodu; yalnızca `/api/v1/cve/*` ve `/api/v1/check` yollarında çalışır (ücretsiz planda günde 100.000 istek, istek başına 10 ms işlemci).
- `products/*.json`: sürüm sorgusunun ürün dizini, 256 kova. `packages/*.json`: Debian/Ubuntu paket dizini (`check?…&distro=`), 256 kova. İkisi de iç dosyadır, biçim sözüne dahil değildir.
- Uygulama paket tablosunun küçüğünü okur: `/veri/paketler.json` (yalnızca paketli izleme varsa indirilir).

## Veriyi doğrulamak

Yayımlanan her veri dosyası, bu depodaki iş akışından çıktığını gösteren bir GitHub imzası (Sigstore) taşır. Doğrulamak için:

    curl -O https://yamavakti.com/veri/akis.json
    gh attestation verify akis.json -R mustaphaakalin/yama-vakti

Özetler `https://yamavakti.com/veri/SHA256SUMS` adresindedir. Uygulama imzayı kendisi denetlemez; bağlantı HTTPS ile korunur.

## Bilgisayarda denemek

Node.js 22.13 veya üstü gerekir.

    npm install
    npm run topla -- --gun=3     # web/veri altına yazar; ilk çalışma birkaç dakika sürer
    npm run site                 # dist/ : web sürümü, gizlilik sayfaları ve veri
    npx serve dist

Telefonda: `npx expo start`, sonra QR kodunu SDK 58 destekleyen Expo Go ile okut. Veri Cloudflare'den gelir;
yerel veriyle denemek için `EXPO_PUBLIC_VERI_URL=http://BILGISAYAR_IP:3000/veri npx expo start`.

## İlk kurulum

1. **Cloudflare:** Workers yetkili bir API belirteci oluştur (yalnızca "Workers Scripts: Edit"). GitHub'da Settings > Secrets and variables > Actions bölümüne
   `CLOUDFLARE_API_TOKEN` ve `CLOUDFLARE_ACCOUNT_ID` olarak ekle.
2. GitHub > Actions > **Veriyi topla ve yayınla** > Run workflow. Site `https://yamavakti.com`,
   gizlilik politikası `/privacy`, kullanım koşulları `/terms` (İngilizceleri `/privacy-en`, `/terms-en`) adresinde açılır.
3. **Expo:** proje expo.dev'de açık ve `app.json` içinde bağlı. `EXPO_TOKEN` gizli bilgisini ekle.
4. **iPhone önizlemesi:** Actions > OTA güncelleme > kip "expo-go". Sonra Expo Go'da projeyi aç.
5. İsteğe bağlı: `NVD_API_KEY` (nvd.nist.gov/developers/request-an-api-key). Yoksa NVD istekleri 6,5 saniye arayla gider.

## Telegram kanalı (isteğe bağlı)

Tek yönlü bir kanaldır, grup değildir. Saldırılarda kullanılan yeni açıklar iki dilde, SGB bildirimleri yalnızca Türkçe kanala gider.

1. Telegram'da herkese açık bir kanal aç. @BotFather ile bir bot oluştur, botu kanala yalnızca "mesaj gönderme" yetkili yönetici yap.
2. GitHub'a gizli bilgi olarak `TELEGRAM_BOT_TOKEN`, değişken (Variables) olarak `TELEGRAM_KANAL_TR` ve varsa `TELEGRAM_KANAL_EN` ekle (@ olmadan).
3. Sonraki çalışmada uygulamanın Ayarlar sayfasında "Telegram'dan al haberi" düğmesi kendiliğinden belirir. İlk çalışma eski kayıtları göndermez.

Göndermeden denemek için: `TELEGRAM_KANAL_TR=deneme npm run telegram -- --dene`

Expo Go arka plan görevini çalıştırmaz: bildirimler ancak derlenmiş uygulamada denenebilir.
OTA akışı Namaz Vakti'ndekiyle aynıdır (`EXPO_TOKEN`). Mağaza paketinde bir fark var: bu depo herkese açık olduğu için imza anahtarı depoya konmaz.
Anahtarı kendi bilgisayarında bir kez üret, yedeğini güvenli yerde sakla, sonra gizli bilgi olarak ekle:

    # Windows PowerShell
    irm https://raw.githubusercontent.com/mustaphaakalin/yama-vakti/main/kaynak/imza.ps1 | iex

Komut `C:\Users\<kullanıcı>\YamaVakti-imza\yukleme.p12` dosyasını üretir ve metnini panoya kopyalar. Metin `YUKLEME_ANAHTARI`, parola `YUKLEME_SIFRESI` gizli bilgisidir.
`yayin.yml` elle başlatılır; `deneme` seçeneği geçici anahtarla yalnızca derlemeyi dener.
Kural: Android paketi derlenince veya OTA yayınlanınca, aynı koddan Expo Go önizlemesi de yayınlanır (`ota.yml`, `kip=expo-go`).

## Testler

`npm test` gerçek CVE, ICS, SGB ve GitHub kayıtlarından alınmış örneklerle çalışır (`test/ornek`).

## Kaynaklar ve lisanslar

SGB bildirim metinleri yazılı izin olmadan yayımlanamaz ([yasal uyarı](https://siberguvenlik.gov.tr/yasal-uyarilar)); izin gelince depo değişkenlerine `SGB_METIN_IZNI=var` eklenir. GitHub Advisory Database verisi CC BY 4.0. NVD, API'sini kullanan uygulamalardan
şu bildirimi ister: "This product uses the NVD API but is not endorsed or certified by the NVD." Yazı tipi Readex Pro, SIL Open Font License.
