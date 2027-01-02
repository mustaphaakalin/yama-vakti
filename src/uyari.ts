import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { haberAyir } from './hukum';
import { STRINGS } from './i18n';
import { durumOku, izlemeler } from './store';
import { esikte, roleUyar } from './suz';
import type { Akis } from './tur';
import { akisGetir, paketGetir, surumGetir } from './veri';

/**
 * Uyarılar telefonda üretilir: görev akışı indirir, izleme listesiyle burada karşılaştırır ve yerel bildirim gösterir.
 * Sunucu ne izlediğini bilmez. Karşılığında uyarı anlık değildir; görevin zamanını işletim sistemi seçer.
 */
const GOREV = 'yamavakti-denetle';
const GORULEN = 'yamavakti.gorulen.v1';
const KANAL = 'zafiyet';
const telefon = Platform.OS !== 'web';

/** Kullanıcının gördüğü kayıtları işaretler ki aynı zafiyet için ikinci kez haber verilmesin. */
export const gorulduYaz = (a: Akis, haric: Set<string> = new Set()) => AsyncStorage.setItem(GORULEN, JSON.stringify(a.kayitlar.filter((k) => !haric.has(k.id)).map((k) => `${k.id}:${k.oncelik}`))).catch(() => {});

export async function denetle(dilTelefon: 'tr' | 'en' = 'en') {
  const s = await durumOku();
  if (s.settings.uyari === 'kapali') return 0;
  const a = await akisGetir();
  const ham = await AsyncStorage.getItem(GORULEN);
  // İlk denetimde elde karşılaştıracak bir şey yoktur; yüzlerce eski kaydı bildirme.
  if (!ham) {
    await gorulduYaz(a);
    return 0;
  }
  const gorulen = new Set<string>(JSON.parse(ham));
  // Seviyesi yükselen kayıt (ör. KEV'e giren) yeniden haber verilir.
  // Kullanıcının "yamaladım" ya da "bizi etkilemiyor" dediği kayıt için haber verilmez.
  const yeni = a.kayitlar.filter((k) => !gorulen.has(`${k.id}:${k.oncelik}`) && !s.isler[k.id]);
  let l = yeni.filter((k) => k.oncelik === 'hemen' && roleUyar(k, s.rol ?? 'hepsi'));
  let susan: string[] = [];
  if (s.settings.uyari === 'izlenen') {
    // Sürüm tablosu alınamazsa hiçbir şey susturulmaz.
    const iz = izlemeler(s);
    const surum = yeni.length && iz.some((x) => x.surum) ? await surumGetir().catch(() => null) : null;
    const paket = yeni.length && iz.some((x) => x.dagitim) ? await paketGetir().catch(() => null) : null;
    const x = haberAyir(yeni, iz, { surum, paket });
    l = x.haber.filter((k) => esikte(k, s.settings.esik));
    // Eşiğin altında kalan da görülmüş sayılmaz: puanı sonradan yükselirse haber verilir.
    susan = [...x.susan, ...x.haber.filter((k) => !esikte(k, s.settings.esik))].map((k) => k.id);
  }
  // Susturulan kayıt görülmüş sayılmaz: sürüm aralığı sonradan genişlerse haber verilir.
  await gorulduYaz(a, new Set(susan));
  if (!l.length) return 0;
  const t = STRINGS[s.settings.lang === 'auto' ? dilTelefon : s.settings.lang];
  await Notifications.scheduleNotificationAsync({
    content: { title: l.length === 1 ? `${t.seviye[l[0].oncelik]}: ${l[0].urun}` : t.nTitle(l.length), body: l.length === 1 ? `${l[0].id} ${l[0].baslik}` : [...new Set(l.map((k) => k.urun))].slice(0, 4).join(', '), data: { id: l.length === 1 ? l[0].id : null } },
    trigger: Platform.OS === 'android' ? { channelId: KANAL } : null,
  });
  return l.length;
}

if (telefon) {
  TaskManager.defineTask(GOREV, async () => {
    try {
      const { getLocales } = require('expo-localization') as typeof import('expo-localization');
      await denetle(getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en');
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Ayara göre görevi kurar veya kaldırır. İzin yoksa false döner. */
export async function uyariKur(acik: boolean, kanalAdi: string): Promise<boolean> {
  if (!telefon) return true;
  if (!acik) {
    if (await TaskManager.isTaskRegisteredAsync(GOREV)) await BackgroundTask.unregisterTaskAsync(GOREV);
    return true;
  }
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(KANAL, { name: kanalAdi, importance: Notifications.AndroidImportance.HIGH });
  const izin = await Notifications.requestPermissionsAsync();
  if (!izin.granted) return false;
  // Expo Go arka plan görevini desteklemez; derlenmiş uygulamada çalışır.
  await BackgroundTask.registerTaskAsync(GOREV, { minimumInterval: 60 }).catch(() => {});
  return true;
}
/** Bildirime dokununca açılacak kaydı verir. */
export function bildirimDinle(ac: (id: string) => void) {
  if (!telefon) return () => {};
  const oku = (r: Notifications.NotificationResponse | null) => {
    const id = r?.notification.request.content.data?.id;
    if (typeof id === 'string') ac(id);
  };
  oku(Notifications.getLastNotificationResponse());
  const s = Notifications.addNotificationResponseReceivedListener(oku);
  return () => s.remove();
}
