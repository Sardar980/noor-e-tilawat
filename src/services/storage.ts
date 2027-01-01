import { Capacitor } from '@capacitor/core';
import { Preferences as CapPreferences } from '@capacitor/preferences';
import { DEFAULT_TASBEEH_COUNTERS } from '../data/islamicContent';
import type {
  AppPreferences,
  AudioResumeState,
  BookmarkItem,
  LastReadState,
  RamadanTrackerState,
  ReadingGoalState,
  ReadingHistoryItem,
  TasbeehCounter,
} from '../types';

const STORAGE_PREFIX = 'noor_e_tilawat_v1_';

export function todayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  language: 'en',
  theme: 'day',
  readerTheme: 'mushaf-ivory',
  readerBrightness: 1,
  readingMode: 'arabic-urdu',
  mushafDisplayMode: 'arabic-only',
  showUrduTranslation: false,
  showEnglishTranslation: false,
  showTafsir: false,
  urduEdition: 'ur.jalandhry',
  mushafZoom: 1,
  translationEdition: 'ur.jalandhry',
  tafsirEdition: 'ur-tafseer-ibn-e-kaseer',
  arabicFontSize: 28,
  arabicLineHeight: 2.2,
  urduFontSize: 19,
  mushafView: 'ayah-cards',
  selectedReciterId: 'alafasy',
  favoriteReciterIds: ['alafasy', 'sudais', 'sadaqat_ali'],
  audioTranslationReciterId: null,
  calculationMethod: 'Karachi',
  asrMethod: 'Hanafi',
  communityPreference: 'none',
  temperatureUnit: 'C',
  hijriOffset: 0,
  adhanId: 'makkah_ali_mulla',
  favoriteAdhanIds: ['makkah_ali_mulla', 'madinah_essam_bukhari', 'pakistan_abdul_rauf_rufi'],
  prayerReminders: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
    playAdhanAudio: false,
    adhanVolume: 0.8,
    muted: false,
    perPrayerAdhan: {
      fajr: 'makkah_fajr_haram',
      dhuhr: 'makkah_ali_mulla',
      asr: 'pakistan_abdul_rauf_rufi',
      maghrib: 'madinah_essam_bukhari',
      isha: 'makkah_ali_mulla',
    },
  },
  location: {
    city: 'Lahore',
    country: 'Pakistan',
    latitude: 31.5204,
    longitude: 74.3587,
    timeZone: 'Asia/Karachi',
    mode: 'manual',
  },
  tasbeehVibration: true,
};

export const DEFAULT_LAST_READ: LastReadState = {
  surah: 1,
  ayah: 1,
  page: 1,
  juz: 1,
  updatedAt: '1970-01-01T00:00:00.000Z',
};

export const DEFAULT_READING_GOAL: ReadingGoalState = {
  dailyAyahTarget: 20,
  todayAyahsRead: 0,
  streakDays: 0,
  lastActiveDate: todayIsoDate(),
  totalAyahsRead: 0,
};

export const DEFAULT_RAMADAN_TRACKER: RamadanTrackerState = {
  hijriYear: 1448,
  days: {},
};

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value);
  try {
    localStorage.setItem(STORAGE_PREFIX + key, serialized);
  } catch {
    // Ignore storage quota errors cleanly
  }
  // Mirror critical progress & bookmarks to native Android SharedPreferences when running in Capacitor
  if (
    Capacitor.isNativePlatform() &&
    (key === 'last_read' || key === 'bookmarks' || key === 'preferences')
  ) {
    CapPreferences.set({ key: STORAGE_PREFIX + key, value: serialized }).catch(() => {});
  }
}

export async function hydrateNativeCriticalState(): Promise<{
  lastRead?: LastReadState;
  bookmarks?: BookmarkItem[];
}> {
  if (!Capacitor.isNativePlatform()) return {};
  const out: { lastRead?: LastReadState; bookmarks?: BookmarkItem[] } = {};
  try {
    const lr = await CapPreferences.get({ key: STORAGE_PREFIX + 'last_read' });
    if (lr.value) {
      const parsed = JSON.parse(lr.value) as LastReadState;
      if (parsed && parsed.page >= 1 && parsed.page <= 604) {
        out.lastRead = parsed;
      }
    }
    const bm = await CapPreferences.get({ key: STORAGE_PREFIX + 'bookmarks' });
    if (bm.value) {
      const parsed = JSON.parse(bm.value) as BookmarkItem[];
      if (Array.isArray(parsed)) {
        out.bookmarks = parsed;
      }
    }
  } catch {
    // Ignore native read errors
  }
  return out;
}

export function loadPreferences(): AppPreferences {
  const stored = loadJson<Partial<AppPreferences>>('preferences', {});
  const migratedAdhanId =
    stored.adhanId === 'makkah'
      ? 'makkah_ali_mulla'
      : stored.adhanId === 'madinah'
      ? 'madinah_essam_bukhari'
      : stored.adhanId || DEFAULT_PREFERENCES.adhanId;

  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    adhanId: migratedAdhanId,
    favoriteAdhanIds: Array.isArray(stored.favoriteAdhanIds)
      ? stored.favoriteAdhanIds
      : DEFAULT_PREFERENCES.favoriteAdhanIds,
    prayerReminders: {
      ...DEFAULT_PREFERENCES.prayerReminders,
      ...(stored.prayerReminders || {}),
      perPrayerAdhan: {
        ...DEFAULT_PREFERENCES.prayerReminders.perPrayerAdhan,
        ...(stored.prayerReminders?.perPrayerAdhan || {}),
      },
    },
    location: {
      ...DEFAULT_PREFERENCES.location,
      ...(stored.location || {}),
    },
  };
}

export function loadLastRead(): LastReadState {
  const stored = loadJson<Partial<LastReadState>>('last_read', {});
  const page = Number(stored.page);
  const surah = Number(stored.surah);
  const ayah = Number(stored.ayah);
  const juz = Number(stored.juz);
  return {
    surah: Number.isFinite(surah) && surah >= 1 && surah <= 114 ? surah : 1,
    ayah: Number.isFinite(ayah) && ayah >= 1 ? ayah : 1,
    page: Number.isFinite(page) && page >= 1 && page <= 604 ? page : 1,
    juz: Number.isFinite(juz) && juz >= 1 && juz <= 30 ? juz : 1,
    updatedAt: stored.updatedAt || DEFAULT_LAST_READ.updatedAt,
  };
}

export function loadReadingGoal(): ReadingGoalState {
  const g = { ...DEFAULT_READING_GOAL, ...loadJson<Partial<ReadingGoalState>>('reading_goal', {}) };
  const today = todayIsoDate();
  if (g.lastActiveDate !== today) {
    return { ...g, todayAyahsRead: 0, lastActiveDate: today };
  }
  return g;
}

export function loadBookmarks(): BookmarkItem[] {
  return loadJson<BookmarkItem[]>('bookmarks', []);
}

export function loadHistory(): ReadingHistoryItem[] {
  return loadJson<ReadingHistoryItem[]>('history', []);
}

export function loadTasbeeh(): TasbeehCounter[] {
  const list = loadJson<TasbeehCounter[]>('tasbeeh', []);
  return list.length > 0 ? list : DEFAULT_TASBEEH_COUNTERS;
}

export function loadRamadanTracker(): RamadanTrackerState {
  return { ...DEFAULT_RAMADAN_TRACKER, ...loadJson<Partial<RamadanTrackerState>>('ramadan', {}) };
}

export function loadAudioResume(): AudioResumeState | null {
  return loadJson<AudioResumeState | null>('audio_resume', null);
}

export function exportAllBackupJson(): string {
  const payload = {
    app: 'noor-e-tilawat',
    version: 1,
    exportedAt: new Date().toISOString(),
    preferences: loadPreferences(),
    lastRead: loadLastRead(),
    readingGoal: loadReadingGoal(),
    bookmarks: loadBookmarks(),
    history: loadHistory(),
    tasbeeh: loadTasbeeh(),
    ramadanTracker: loadRamadanTracker(),
    audioResume: loadAudioResume(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importBackupJson(raw: string): {
  preferences: AppPreferences;
  lastRead: LastReadState;
  readingGoal: ReadingGoalState;
  bookmarks: BookmarkItem[];
  history: ReadingHistoryItem[];
  tasbeeh: TasbeehCounter[];
  ramadanTracker: RamadanTrackerState;
} {
  const parsed = JSON.parse(raw);
  if (!parsed || parsed.app !== 'noor-e-tilawat') {
    throw new Error('Invalid Noor-e-Tilawat backup file.');
  }
  const preferences: AppPreferences = {
    ...DEFAULT_PREFERENCES,
    ...(parsed.preferences || {}),
    prayerReminders: {
      ...DEFAULT_PREFERENCES.prayerReminders,
      ...(parsed.preferences?.prayerReminders || {}),
    },
    location: {
      ...DEFAULT_PREFERENCES.location,
      ...(parsed.preferences?.location || {}),
    },
  };
  const lastRead: LastReadState = { ...DEFAULT_LAST_READ, ...(parsed.lastRead || {}) };
  const readingGoal: ReadingGoalState = { ...DEFAULT_READING_GOAL, ...(parsed.readingGoal || {}) };
  const bookmarks: BookmarkItem[] = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
  const history: ReadingHistoryItem[] = Array.isArray(parsed.history) ? parsed.history : [];
  const tasbeeh: TasbeehCounter[] =
    Array.isArray(parsed.tasbeeh) && parsed.tasbeeh.length > 0 ? parsed.tasbeeh : DEFAULT_TASBEEH_COUNTERS;
  const ramadanTracker: RamadanTrackerState = { ...DEFAULT_RAMADAN_TRACKER, ...(parsed.ramadanTracker || {}) };

  saveJson('preferences', preferences);
  saveJson('last_read', lastRead);
  saveJson('reading_goal', readingGoal);
  saveJson('bookmarks', bookmarks);
  saveJson('history', history);
  saveJson('tasbeeh', tasbeeh);
  saveJson('ramadan', ramadanTracker);

  return { preferences, lastRead, readingGoal, bookmarks, history, tasbeeh, ramadanTracker };
}
