import type { UrunAralik } from './surum';

/** Toplayıcının ürettiği ve uygulamanın okuduğu veri biçimi. İki taraf da bu dosyayı kullanır. */
export type Seviye = 'hemen' | 'hafta' | 'planla' | 'izle';
export const SEVIYELER: Seviye[] = ['hemen', 'hafta', 'planla', 'izle'];
/** CVSS puanının sözlü karşılığı (FIRST ölçeği). */
export type Siddet = 'kritik' | 'yuksek' | 'orta' | 'dusuk' | 'puansiz';
export const SIDDETLER: Siddet[] = ['kritik', 'yuksek', 'orta', 'dusuk', 'puansiz'];
/** kutuphane: npm, PyPI gibi depolardan projeye eklenen bileşenler. Her kütüphane kaydı yazilim alanında da durur. */
export type Rol = 'sistem' | 'yazilim' | 'kutuphane' | 'ag' | 'donanim';
export const ROLLER: Rol[] = ['sistem', 'yazilim', 'kutuphane', 'ag', 'donanim'];
export type KaynakId = 'cve' | 'kev' | 'sgb' | 'nvd' | 'epss' | 'euvd' | 'ghsa' | 'ics' | 'rhsa' | 'debian' | 'ubuntu';

/** Önceliğin gerekçesi; metni i18n.ts içindedir. */
export type Neden = 'kev' | 'euvd' | 'ssvc' | 'fidye' | 'epss50' | 'pocOtomatik' | 'kritikPoc' | 'kritikOtomatik' | 'epss10' | 'cvss7' | 'sgb' | 'puanYok' | 'dusuk';

export type Cvss = { puan: number; surum: string; vektor: string; kaynak: string };
export type Urun = { satici: string; urun: string; etkilenen: string[]; duzeltilen: string[] };
export type Paket = { eko: string; ad: string; aralik: string; duzeltilen: string | null };
export type BildirimBag = { kaynak: 'sgb' | 'ics' | 'ghsa' | 'rhsa' | 'debian' | 'ubuntu'; no: string; baslik: string; url: string; tarih: string };
/** Dağıtımın yamalı paketi: d "Debian 12", p paket, s düzeltilen sürüm, no duyuru (DSA, DLA, USN). */
export type DagitimYama = { d: string; p: string; s: string; no: string };

export type Kayit = {
  id: string;
  baslik: string;
  aciklama: string;
  yayin: string;
  guncel: string;
  urunler: Urun[];
  paketler: Paket[];
  dagitim?: DagitimYama[];
  cvss: Cvss[];
  cwe: string[];
  ssvc?: { istismar: string; otomatik: string; etki: string };
  kev?: { eklendi: string; son: string; ad: string; eylem: string; fidye: boolean; adli: boolean };
  epss?: { olasilik: number; yuzdelik: number; tarih: string };
  euvd?: { id: string; istismar?: string };
  nvd?: { durum: string };
  bildirimler: BildirimBag[];
  baglantilar: string[];
  /** Üreticinin CVE kaydına yazdığı çözüm, geçici önlem ve kendi duyurusunun adresi. */
  cozum?: string;
  gecici?: string;
  uretici?: string;
  /** Sürüm karşılaştırması için; ayrı dosyada yayımlanır. */
  araliklar?: UrunAralik[];
  kaynaklar: KaynakId[];
  /** Aşağıdakiler birleştirme bitince hesaplanır. */
  roller: Rol[];
  oncelik: Seviye;
  nedenler: Neden[];
};

/** Akış listesindeki kısa satır. */
export type Ozet = {
  id: string;
  baslik: string;
  urun: string;
  tarih: string;
  oncelik: Seviye;
  nedenler: Neden[];
  roller: Rol[];
  kaynaklar: KaynakId[];
  cvss?: number;
  epss?: number;
  son?: string;
  /** Puanlayanların hiçbiri açığın ağdan kullanılabileceğini söylemiyor. Puan yoksa boştur. */
  yerel?: 1;
};

export type Bildirim = {
  kaynak: 'sgb' | 'ics';
  no: string;
  baslik: string;
  tarih: string;
  url: string;
  cve: string[];
  etki?: string;
  cozum?: string;
};

export type KaynakDurumu = { id: KaynakId; durum: 'tamam' | 'hata' | 'kapali'; son: string | null; adet: number; aciklama?: string };
export type Akis = { surum: 1; uretim: string; kaynaklar: KaynakDurumu[]; kayitlar: Ozet[]; /** Telegram kanal adları; boşsa düğme görünmez. */ telegram?: { tr?: string; en?: string }; /** Son üç günün en yeni SGB bildirimleri; Türkçe ana sayfanın üstünde durur. */ sgb?: Pick<Bildirim, 'no' | 'baslik' | 'tarih' | 'cve'>[] };
/** GitHub'ın bildirdiği zararlı paketler: [GHSA no, ortam, ad, sürüm aralığı ('' hepsi), tarih] */
export type Zararli = [string, string, string, string, string][];
/** Penceredeki bütün CVE'ler, düşük öncelikliler dahil: [no, ürün, seviye, tarih]. İzleme listesi bununla eşleşir. */
export type Dizin = [string, string, Seviye, string, 1?][];

export const DILIM_SAYISI = 64;
/** Ayrıntılar 64 dosyaya bölünür; hangi kaydın hangi dosyada olduğu numarasından bulunur. */
export const dilim = (id: string): number => {
  const m = /-(\d+)$/.exec(id);
  const n = m && id.startsWith('CVE-') ? Number(m[1]) : [...id].reduce((a, h) => a + h.charCodeAt(0), 0);
  return n % DILIM_SAYISI;
};
