import type { Lang } from './i18n';
import type { Rol } from './tur';

/** Açık türüne (CWE) göre genel öneriler. Kaynaklardan alınmaz; uygulamada da böyle belirtilir. */
type Oneri = { ad: string; ne: string; yazilim: string; isletme: string };
type Tur = { cwe: number[]; tr: Oneri; en: Oneri };

const TURLER: Tur[] = [
  {
    cwe: [77, 78, 88, 94, 95, 96, 917, 1336],
    tr: { ad: 'Komut veya kod çalıştırma', ne: 'Dışarıdan gelen veri, sistemde komut ya da kod olarak çalışabiliyor.', yazilim: 'Kabuk çağırma; süreci argüman dizisiyle başlat. Kullanıcı verisini eval, şablon veya ifade motoruna verme.', isletme: 'Yönetim arayüzünü internete kapat, servisi düşük yetkiyle çalıştır, beklenmeyen alt süreçleri günlüklerde ara.' },
    en: { ad: 'Command or code execution', ne: 'Input from outside can run as a command or code on the system.', yazilim: 'Do not call a shell; start processes with an argument array. Never pass user data to eval, template or expression engines.', isletme: 'Take the admin interface off the internet, run the service with low privileges, and look for unexpected child processes in logs.' },
  },
  {
    cwe: [89, 564, 943],
    tr: { ad: 'SQL enjeksiyonu', ne: 'Saldırgan veritabanı sorgusunu değiştirebiliyor.', yazilim: 'Bütün sorguları parametreli yap. Tablo ve sütun adlarını izin listesinden seç. Veritabanı kullanıcısının yetkisini daralt.', isletme: 'WAF kuralını geçici önlem say. Veritabanı günlüklerinde olağandışı sorgu ve toplu okuma ara.' },
    en: { ad: 'SQL injection', ne: 'An attacker can change the database query.', yazilim: 'Parameterize every query. Pick table and column names from an allowlist. Reduce the database user’s privileges.', isletme: 'Treat a WAF rule as temporary. Look for unusual queries and bulk reads in database logs.' },
  },
  {
    cwe: [79, 80, 83, 87],
    tr: { ad: 'Siteler arası betik (XSS)', ne: 'Saldırganın betiği başka bir kullanıcının tarayıcısında çalışabiliyor.', yazilim: 'Çıktıyı bulunduğu yere göre kaçışla. Zengin metni denenmiş bir temizleyiciden geçir. Sıkı bir CSP ekle, çerezleri HttpOnly yap.', isletme: 'Yönetici hesaplarını ayrı tarayıcıda kullandır. Yamadan sonra yönetici oturumlarını kapattır.' },
    en: { ad: 'Cross-site scripting (XSS)', ne: 'An attacker’s script can run in another user’s browser.', yazilim: 'Escape output for its context. Run rich text through a proven sanitizer. Add a strict CSP and make cookies HttpOnly.', isletme: 'Use a separate browser for admin accounts. End admin sessions after patching.' },
  },
  {
    cwe: [22, 23, 24, 35, 36, 59, 73],
    tr: { ad: 'Dizin aşımı', ne: 'Saldırgan, izin verilen klasörün dışındaki dosyalara ulaşabiliyor.', yazilim: 'Yolu çözümledikten sonra kök klasörün içinde kaldığını denetle. Dosyayı ad yerine kimlikle iste.', isletme: 'Servis hesabının dosya yetkisini daralt. Dosyalara erişildiyse içlerindeki parola ve anahtarları değiştir.' },
    en: { ad: 'Path traversal', ne: 'An attacker can reach files outside the allowed folder.', yazilim: 'Resolve the path, then check it is still inside the root folder. Request files by ID, not by name.', isletme: 'Reduce the service account’s file permissions. If files were accessed, change any passwords and keys in them.' },
  },
  {
    cwe: [434],
    tr: { ad: 'Denetimsiz dosya yükleme', ne: 'Tehlikeli türde bir dosya yüklenip çalıştırılabiliyor.', yazilim: 'Türü içerikten doğrula, adı sunucuda üret, yüklenenleri web kökünün dışında tut.', isletme: 'Yükleme klasöründe betik çalıştırmayı kapat. Klasörde web kabuğu ara.' },
    en: { ad: 'Unrestricted file upload', ne: 'A dangerous file can be uploaded and run.', yazilim: 'Check the type from the content, generate names on the server, and store uploads outside the web root.', isletme: 'Disable script execution in the upload folder. Search it for web shells.' },
  },
  {
    cwe: [502],
    tr: { ad: 'Güvensiz seri çözme', ne: 'Güvenilmeyen veri nesneye çevrilirken kod çalıştırılabiliyor.', yazilim: 'Yerel nesne serileştirme yerine JSON gibi salt veri biçimi kullan. Zorunluysa sınıf izin listesi koy ve imza doğrula.', isletme: 'Servis portunu yalnızca gereken kaynaklara aç. Uygulama sürecinden başlayan alt süreçleri izle.' },
    en: { ad: 'Unsafe deserialization', ne: 'Code can run while untrusted data is turned into an object.', yazilim: 'Use a data-only format such as JSON instead of native object serialization. If you must, allowlist classes and verify a signature.', isletme: 'Open the service port only to the sources that need it. Watch child processes started by the application.' },
  },
  {
    cwe: [287, 288, 289, 290, 294, 302, 303, 304, 305, 306, 307, 384, 613, 1390, 1391],
    tr: { ad: 'Kimlik doğrulama atlatma', ne: 'Saldırgan geçerli bir giriş yapmadan içeri girebiliyor.', yazilim: 'Denetimi her uçta sunucuda yap, varsayılanı “reddet” olsun. Başlık ve istemci verisine güvenme.', isletme: 'Yönetim arayüzünü VPN arkasına al. Yamadan sonra bilinmeyen hesap, anahtar ve oturum ara; parolaları değiştir.' },
    en: { ad: 'Authentication bypass', ne: 'An attacker can get in without a valid sign-in.', yazilim: 'Check on the server at every endpoint and deny by default. Do not trust headers or client data.', isletme: 'Put the admin interface behind a VPN. After patching, look for unknown accounts, keys and sessions, and change passwords.' },
  },
  {
    cwe: [250, 264, 266, 269, 276, 281, 284, 285, 425, 639, 732, 862, 863],
    tr: { ad: 'Yetki denetimi hatası', ne: 'Kullanıcı, yetkisi olmayan veriye veya işleme ulaşabiliyor.', yazilim: 'Her istekte kaydın sahibini ve rolü denetle. Başka kullanıcının kaydını isteyen testler yaz.', isletme: 'Düşük yetkili hesapları gözden geçir. Günlüklerde yetki yükseltme ve sıra dışı erişim ara.' },
    en: { ad: 'Missing or broken authorization', ne: 'A user can reach data or actions they have no right to.', yazilim: 'Check the record’s owner and the role on every request. Write tests that ask for another user’s record.', isletme: 'Review low-privilege accounts. Look for privilege escalation and unusual access in logs.' },
  },
  {
    cwe: [119, 120, 121, 122, 124, 125, 126, 131, 190, 191, 401, 415, 416, 476, 787, 788, 824, 843],
    tr: { ad: 'Bellek hatası', ne: 'Program belleği yanlış kullanıyor; çökebilir veya kod çalıştırılabilir.', yazilim: 'Bağımlılığı güncelleyip yeniden derle. Derleyici korumalarını aç, ayrıştırıcıları fuzzing ile sına.', isletme: 'Güncellemeden sonra servisi veya cihazı yeniden başlat; eski sürüm bellekte kalabilir. Sık çökmeleri saldırı belirtisi say.' },
    en: { ad: 'Memory error', ne: 'The program misuses memory; it may crash or run an attacker’s code.', yazilim: 'Update the dependency and rebuild. Turn on compiler protections and fuzz your parsers.', isletme: 'Restart the service or device after updating; the old version may stay in memory. Treat repeated crashes as a sign of attack.' },
  },
  {
    cwe: [918],
    tr: { ad: 'Sunucuya istek yaptırma (SSRF)', ne: 'Saldırgan, sunucuyu iç ağdaki adreslere istek göndermeye zorlayabiliyor.', yazilim: 'Hedefi izin listesinden seç. DNS çözümünden sonra iç adresleri engelle, yönlendirmeleri izleme.', isletme: 'Sunucunun dışarı ve bulut üstveri adresine çıkışını kısıtla. Bulut anahtarlarını yenile.' },
    en: { ad: 'Server-side request forgery (SSRF)', ne: 'An attacker can make the server send requests to internal addresses.', yazilim: 'Pick destinations from an allowlist. Block internal addresses after DNS resolution and do not follow redirects.', isletme: 'Restrict outbound traffic and access to the cloud metadata address. Rotate cloud keys.' },
  },
  {
    cwe: [352],
    tr: { ad: 'Siteler arası istek sahteciliği (CSRF)', ne: 'Oturumu açık kullanıcıya, haberi olmadan işlem yaptırılabiliyor.', yazilim: 'Durum değiştiren isteklerde CSRF belirteci iste, çerezlere SameSite ekle.', isletme: 'Yöneticiler işi bitince oturumu kapatsın. Yönetim paneline erişimi daralt.' },
    en: { ad: 'Cross-site request forgery (CSRF)', ne: 'A signed-in user can be made to perform an action unknowingly.', yazilim: 'Require a CSRF token on state-changing requests and set SameSite on cookies.', isletme: 'Have admins sign out when done. Restrict access to the admin panel.' },
  },
  {
    cwe: [200, 201, 209, 256, 259, 311, 312, 319, 321, 327, 497, 522, 532, 538, 552, 798],
    tr: { ad: 'Bilgi veya parola sızıntısı', ne: 'Gizli kalması gereken bilgi okunabiliyor ya da ürünün içinde sabit parola var.', yazilim: 'Gizli bilgileri koddan ve günlüklerden çıkar, bir kasada tut. Hata iletilerinde iç bilgi verme.', isletme: 'Yama yetmez: açığa çıkmış olabilecek parola, anahtar ve belirteçleri yenile.' },
    en: { ad: 'Leaked information or credentials', ne: 'Information that should be secret can be read, or the product has a built-in password.', yazilim: 'Remove secrets from code and logs and keep them in a vault. Do not reveal internals in error messages.', isletme: 'Patching is not enough: rotate passwords, keys and tokens that may have been exposed.' },
  },
  {
    cwe: [400, 404, 407, 409, 674, 770, 772, 835, 1333],
    tr: { ad: 'Hizmet engelleme', ne: 'Küçük bir istek sistemi kilitleyebiliyor veya kaynaklarını tüketebiliyor.', yazilim: 'Boyut, derinlik ve süre sınırı koy. Geri izlemeli düzenli ifadelerden kaçın.', isletme: 'Hız sınırı ve kaynak kotası uygula. Yedekliliği sına.' },
    en: { ad: 'Denial of service', ne: 'A small request can lock up the system or use up its resources.', yazilim: 'Limit size, depth and time. Avoid regular expressions that backtrack.', isletme: 'Apply rate limits and resource quotas. Test your failover.' },
  },
];
const GENEL: Record<Lang, Oneri> = {
  tr: { ad: '', ne: '', yazilim: 'Bağımlılıklarında bu ürünün olup olmadığına bak, düzeltilen sürüme geç ve testleri çalıştır.', isletme: 'Ürünün sende olup olmadığını envanterden doğrula. Yama yoksa erişimi daralt ve üretici duyurusunu izle.' },
  en: { ad: '', ne: '', yazilim: 'Check whether this product is among your dependencies, move to the fixed version and run your tests.', isletme: 'Confirm in your inventory whether you use this product. If there is no patch, restrict access and follow the vendor advisory.' },
};
export function rehberBul(cwe: string[], dil: Lang): Oneri {
  const n = cwe.map((x) => Number(x.slice(4)));
  for (const x of n) {
    const t = TURLER.find((y) => y.cwe.includes(x));
    if (t) return t[dil];
  }
  return GENEL[dil];
}
export const rolOnerisi = (o: Oneri, r: Rol) => (r === 'yazilim' ? o.yazilim : o.isletme);
