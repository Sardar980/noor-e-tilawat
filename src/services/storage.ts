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
  readingMode: 'arabic-urdu',
  mushafDisplayMode: 'arabic-only',
  mushafZoom: 1,
  translationEdition: 'ur.jalandhry',
  tafsirEdition: 'ur-tafseer-ibn-e-kaseer',
  arabicFontSize: 30,
  urduFontSize: 20,
  mushafView: 'ayah-cards',
  selectedReciterId: 'alafasy',
  favoriteReciterIds: ['alafasy', 'sudais', 'sadaqat_ali'],
  audioTranslationReciterId: null,
  calculationMethod: 'Karachi',
  asrMethod: 'Hanafi',
  communityPreference: 'none',
  temperatureUnit: 'C',
  hijriOffset: 0,
  adhanId: 'makkah',
  prayerReminders: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
    playAdhanAudio: false,
    adhanVolume: 0.75,
    muted: false,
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
  updatedAt: new Date().toISOString(),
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
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadPreferences(): AppPreferences {
  const stored = loadJson<Partial<AppPreferences>>('preferences', {});
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    prayerReminders: {
      ...DEFAULT_PREFERENCES.prayerReminders,
      ...(stored.prayerReminders || {}),
    },
    location: {
      ...DEFAULT_PREFERENCES.location,
      ...(stored.location || {}),
    },
  };
}

export function loadLastRead(): LastReadState {
  return { ...DEFAULT_LAST_READ, ...loadJson<Partial<LastReadState>>('last_read', {}) };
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
