# Yapılacaklar

## Yayını engelleyenler

- [ ] Android'de derlenmiş uygulamayı ve bildirimleri dene

## Mağazadan önce

- [ ] KVKK yurt dışı aktarım: metinler güncellendi (31.12.2026). Açık kalan: Cloudflare ve Expo'dan Kurul'un standart sözleşmesini (SS-2) istemek; imzalanırsa 5 iş günü içinde Kuruma bildirmek
- [ ] iPhone için Apple Developer üyeliği

## İzlenecekler

- [ ] Google Search Console (kuruldu, 31.12.2026): dizine giren sayfa sayısına Ocak sonunda bak. Cloudflare'deki `google-site-verification` TXT kaydı silinmemeli
- [ ] Kasım 2027: CVE sayfaları sınıra yaklaşır; ziyaret varsa 5 $'lık plan, yoksa eskiler kendiliğinden silinir
- [x] İlk gerçek Telegram iletisinin görünümü
- [ ] Telegram günlük özeti (her akşam 20:00 sonrası, 02.01.2027'de eklendi): ilk birkaç akşam kontrol et
- [ ] `npm audit`: kalan uyarılar Expo ve SVG paketlerinin içinden geliyor, onların güncellemesini bekliyor
- [ ] cron-job.org'daki GitHub anahtarı (`yama-vakti-cron`) 31 Aralık 2027'de biter; önce yenile
- [ ] yamavakti.com süresi: 2028 sonu (Cloudflare Registrar, 2 yıllık)
- [ ] `security.txt` bitiş tarihi: 30 Aralık 2027

## Sonra

- [ ] Veri imzasını uygulamanın kendisinin denetlemesi (yerel şifreleme paketi gerekir; sıradaki mağaza paketinde)
- [ ] Türkçe özet: makine çevirisi etiketiyle

LinkedIn'den gelen öneriler (01.01.2027):

- [x] Destek bitiş tarihi: uygulamada İzlediklerim'de vardı; API'nin sürüm sorgusuna (`support`) ve sitedeki deneme kutusuna da eklendi
- [x] Tarama geçmişi ve öncekiyle karşılaştırma: İzlediklerim > Tara ve karşılaştır; son 30 tarama, yalnızca cihazda
- [x] Yazılım kütüphaneleri (npm, PyPI vb.) için ayrı alan; API'de `library`. Kayıtlar Yazılım'da da durur
- [x] İzlenen ürünü "internete açık" diye işaretleme: bir basamak yükselir, üste çıkar, bildirimde öne geçer

## Bitti (31 Aralık 2026)

- [x] EUVD istismar kataloğunun tamamı; veri dosyalarında GitHub imzası; iki dilde 212 adımlık ekran denetimi
- [x] CVE sayfaları (`/cve/…`): Hemen, Bu hafta ve SGB kayıtları; arşiv `veri` dalında (`sayfalar.json.gz`), sınır 19.000, site haritası `/sitemap.xml`
- [x] Nöbetçi (`nobet.yml`): veri durur veya kaynak susarsa depoda "Arıza" kaydı açar, GitHub e-posta atar
- [x] "Yamaladım" ve "Bizi etkilemiyor" işaretleri; İzlediklerim'de açık iş listesi
- [x] RSS: `/rss.xml` (Türkçe), `/rss-en.xml` (İngilizce)
- [x] Üreticinin çözüm metni ve duyuru bağlantısı, Red Hat güncellemeleri
- [x] Destek bitiş tarihleri, zararlı paketler, haftalık özet, etkilenmeyen sürüme bildirim göndermeme
- [x] Öneri ve istek ekranı; Gmail'de "Yama Vakti" etiketi ve süzgeci
- [x] Kararlar: SGB'den yalnızca başlık, numara ve bağlantı; depo lisanssız; İngilizce Telegram kanalı yok; önce Google Play
- [x] Marka araştırması: TÜRKPATENT'te "yama vakti", "yamavakti", "patch time", "patchtime" kaydı yok (31 Aralık 2026)
- [x] İmza anahtarı, Android paketi 1.0.0 (2), Play Console kaydı, dahili test (31.12.2026)
- [x] Play formları, iki dilde mağaza sayfası, kapalı test incelemeye gönderildi (31.12.2026)
- [x] yamavakti.com; site simgesi; iki dilde mağaza görselleri; iPhone'da Expo Go ile bakıldı
- [x] Dokuz kaynak, tekilleştirme, öncelik, sürüm karşılaştırması
- [x] Site, gizlilik politikası, kullanım koşulları, 404, security.txt (Cloudflare)
- [x] Telegram kanalı ve botu, simge, iki dilde ad ve mağaza metinleri
- [x] Expo projesi ve iPhone önizlemesi
- [x] Tutarlılık denetimi: iki dil, üç ekran boyu, açık ve koyu görünüm

## Play sonrası

- [x] Kapalı test onaylandı ve yayında; 20 testçiye davet gönderildi (31.12.2026)
- [ ] Kapalı test: en az 12 kişi katılınca 14 gün sayılır; sonra üretim başvurusu
- [x] Sürüm 1.0.0 (3) kapalı testte yayında (01.01.2027)
- [x] Sürüm 1.0.0 (4) kapalı testte yayında, 32 mağaza görseli yenilendi; testçilere haber verildi (01.01.2027)
- [ ] Android'de bildirim denemesi (testçilerden)
- [ ] Google Play'de herkese açılınca LinkedIn'i güncelle: gönderideki "yayınlama sürecinde" cümlesi, projedeki "in closed testing" ifadesi
- [x] Testçi geri bildirimi (Tuğrul Bey, 02.01.2027): mesleğe göre hazır paketler, bildirim eşiği, "java" yazınca JavaScript gelmemesi, ana sayfada "ürünlerini ekle" kartı
- [ ] Sonraki mağaza gönderiminde açıklamaya hazır paketleri ekle
- [ ] Kurulu program listesini (winget, brew, dpkg) yapıştırınca sürümleri kontrol eden kutu; bilgisayar taramasının ara çözümü
- [ ] Bilgisayarı tarayıp eski sürümleri söyleyen masaüstü programı (Tuğrul Bey'in önerisi; büyük iş, üretim yayınından sonra)
- [ ] Bildirim denemesi geçince mağaza açıklamasına satır ekle ("BENİ ETKİLİYOR MU?" / "DOES IT AFFECT YOU?"), üretim başvurusundan önce:
  - TR: "Bildirimleri aç, izlediğin ürünlerde yeni bir açık çıkınca telefonuna haber gelsin"
  - EN: "Turn on notifications to hear about new flaws in the products you watch"
- [x] Herkese açık API v1 (LinkedIn'den gelen öneri): özet, acil, bütün liste, tek CVE, "etkileniyor muyum" sorgusu; iki dilde anlatım; Wazuh betiği, Grafana ve Zabbix tarifleri (01.01.2027)
- [ ] API: Wazuh tarifini gerçek bir Wazuh 4.x sunucusunda dene; Grafana ve Zabbix tarifleri de denenmedi
- [x] Debian (DSA, DLA) ve Ubuntu (USN) yamaları: uygulama, CVE sayfaları ve API (`distribution_fixes`), koşullar (01.01.2027)
- [x] Dağıtım sürümüne göre sorgu: uygulamada İzlediklerim, API'de `distro`, sitede deneme kutusu (01.01.2027)
- [ ] Reklam eklenirse: yeni sürüm, reklam ve veri güvenliği beyanı, gizlilik metni, izin ekranı, kaynakların ticari kullanım koşulları
