# Yapılacaklar

## Yayını engelleyenler

- [ ] Zamanlayıcı: GitHub'ın 15 dakikalık çalışması henüz kendiliğinden başlamadı. Başlamazsa dışarıdan tetikleme kurulacak
- [ ] SGB'den yazılı izin (iletisim@siberguvenlik.gov.tr). Gelince `SGB_METIN_IZNI=var` değişkeni; gelmezse yalnızca başlık ve bağlantı kalır
- [ ] iPhone'da Expo Go ile önizlemeye bak
- [ ] Android'de derlenmiş uygulamayı ve bildirimleri dene

## Mağazadan önce

- [ ] İmza anahtarı: `YUKLEME_ANAHTARI` ve `YUKLEME_SIFRESI` gizli bilgileri
- [ ] Mağaza ekran görüntüleri ve tanıtım görseli (iki dilde)
- [ ] Gizlilik politikası ve kullanım koşullarını bir avukata okut (KVKK: Cloudflare ve Expo'ya yurt dışı aktarım)
- [ ] Marka araştırması: "Yama Vakti" ve "Patch Time" (TÜRKPATENT)
- [ ] Google Play kapalı testi; iPhone için Apple Developer üyeliği
- [ ] Depo lisansı: açık depoda lisans yok, kod görülebilir ama kullanılamaz

## İzlenecekler

- [ ] İlk gerçek Telegram iletisinin görünümü
- [ ] `npm audit`: kalan uyarılar Expo ve SVG paketlerinin içinden geliyor, onların güncellemesini bekliyor
- [ ] `security.txt` bitiş tarihi: 30 Aralık 2027

## Sonra

- [ ] Üretici bildirimleri: Microsoft, Cisco, Red Hat, Fortinet (CVE'ye bağlanır, yeni kayıt açmaz)
- [ ] Ürün desteği bitiş tarihleri (endoflife.date)
- [ ] Zararlı yazılım paketleri (npm, PyPI)
- [ ] EUVD'nin AB istismar kataloğunun tamamı; şu an yalnızca son 8 kayıt geliyor
- [ ] Haftalık özet
- [ ] Etkilenmeyen sürüm için bildirim göndermeme

## Bitti (31 Aralık 2026)

- [x] Sekiz kaynak, tekilleştirme, öncelik, sürüm karşılaştırması
- [x] Site, gizlilik politikası, kullanım koşulları, 404, security.txt (Cloudflare)
- [x] Telegram kanalı ve botu, simge, iki dilde ad ve mağaza metinleri
- [x] Expo projesi ve iPhone önizlemesi
- [x] Tutarlılık denetimi: iki dil, üç ekran boyu, açık ve koyu görünüm
