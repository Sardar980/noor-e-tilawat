import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getAdhanById } from '../data/adhanLibrary';
import type { DailyPrayerSchedule } from './prayerService';
import type { PrayerKey, PrayerReminderConfig } from '../types';

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

const PRAYER_NOTIF_IDS: Record<PrayerKey, number> = {
  fajr: 5001,
  dhuhr: 5002,
  asr: 5003,
  maghrib: 5004,
  isha: 5005,
};

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function checkNotificationPermissionStatus(): Promise<NotificationPermissionState> {
  if (isNativeAndroid()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'prompt';
}

export async function requestAdhanNotificationPermission(): Promise<NotificationPermissionState> {
  if (isNativeAndroid()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') return 'granted';
    if (res === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'unsupported';
  }
}

export async function syncNativePrayerNotifications(
  schedule: DailyPrayerSchedule,
  reminders: PrayerReminderConfig,
  cityName: string,
  defaultAdhanId = 'makkah_ali_mulla'
): Promise<{ scheduledCount: number; platform: 'android' | 'web'; note: string }> {
  if (!isNativeAndroid()) {
    return {
      scheduledCount: 0,
      platform: 'web',
      note: 'Web browsers cannot guarantee background Adhan alarms when tabs are closed. Install the Android APK for native scheduled local notifications.',
    };
  }

  const perm = await checkNotificationPermissionStatus();
  if (perm !== 'granted') {
    return {
      scheduledCount: 0,
      platform: 'android',
      note: 'Android POST_NOTIFICATIONS permission is not granted. Background prayer reminders cannot fire until you grant permission in Android settings.',
    };
  }

  try {
    // Cancel existing prayer notifications before rescheduling with current location's exact local times
    await LocalNotifications.cancel({
      notifications: Object.values(PRAYER_NOTIF_IDS).map((id) => ({ id })),
    });

    if (reminders.muted) {
      return {
        scheduledCount: 0,
        platform: 'android',
        note: 'Adhan notifications are currently muted. Unmute to schedule prayer alerts.',
      };
    }

    const now = Date.now();
    const prayers: Array<{ key: PrayerKey; label: string; time: Date }> = [
      { key: 'fajr', label: 'Fajr', time: schedule.fajr },
      { key: 'dhuhr', label: 'Dhuhr', time: schedule.dhuhr },
      { key: 'asr', label: 'Asr', time: schedule.asr },
      { key: 'maghrib', label: 'Maghrib', time: schedule.maghrib },
      { key: 'isha', label: 'Isha', time: schedule.isha },
    ];

    const toSchedule = prayers
      .filter((p) => reminders[p.key])
      .map((p) => {
        let fireAt = new Date(p.time.getTime());
        if (fireAt.getTime() <= now) {
          fireAt = new Date(fireAt.getTime() + 24 * 60 * 60 * 1000);
        }
        const prayerAdhan = getAdhanById(reminders.perPrayerAdhan?.[p.key] || defaultAdhanId);
        return {
          id: PRAYER_NOTIF_IDS[p.key],
          title: `${p.label} Prayer Time — Noor-e-Tilawat`,
          body: `It is time for ${p.label} prayer in ${cityName}${reminders.playAdhanAudio ? ` • ${prayerAdhan.muezzin}` : ''}.`,
          schedule: { at: fireAt, allowWhileIdle: true },
          sound: reminders.playAdhanAudio ? prayerAdhan.androidRawSound : undefined,
          smallIcon: 'ic_stat_noor',
        };
      });

    if (toSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: toSchedule });
    }

    return {
      scheduledCount: toSchedule.length,
      platform: 'android',
      note: `Scheduled ${toSchedule.length} upcoming prayer reminders on Android (${reminders.playAdhanAudio ? 'Adhan Audio mode' : 'Notification-Only mode'}). Honest Android note: exact alarm timing and background playback still depend on Android Do Not Disturb, Exact Alarm settings, and OEM battery optimization.`,
    };
  } catch (err) {
    return {
      scheduledCount: 0,
      platform: 'android',
      note: `Could not schedule Android notifications (${err instanceof Error ? err.message : 'OS restriction'}). Check notification and battery permissions in Android settings.`,
    };
  }
}
