export type AppTab = 'home' | 'quran' | 'audio' | 'tools' | 'settings';

export type ToolView =
  | 'hub'
  | 'adhan'
  | 'manzil'
  | 'rooh'
  | 'ajmal'
  | 'prayer'
  | 'qibla'
  | 'calendar'
  | 'tasbeeh'
  | 'asma'
  | 'duas'
  | 'special'
  | 'guide'
  | 'zakat'
  | 'ramadan'
  | 'knowledge'
  | 'bookmarks'
  | 'downloads'
  | 'account'
  | 'privacy';

export type UiLanguage = 'en' | 'ur';
export type ThemeMode = 'day' | 'night';
export type ReaderPaperTheme = 'mushaf-ivory' | 'sepia-parchment' | 'night-emerald';
export type ReadingMode = 'arabic-urdu' | 'arabic-only' | 'translation-only';
export type MushafDisplayMode = 'arabic-only' | 'arabic-urdu' | 'arabic-en' | 'arabic-urdu-en' | 'arabic-urdu-tafsir';
export type TranslationEdition = 'ur.jalandhry' | 'ur.junagarhi' | 'ur.kanzuliman' | 'en.sahih';
export type UrduTranslationEdition = 'ur.jalandhry' | 'ur.junagarhi' | 'ur.kanzuliman';
export type TafsirEdition = 'ur-tafseer-ibn-e-kaseer' | 'ur-tafsir-bayan-ul-quran' | 'en-tafisr-ibn-kathir';
export type ReciterCategory = 'makkah' | 'madinah' | 'pakistan' | 'international';
export type AdhanCategory = 'makkah' | 'madinah' | 'pakistan';
export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type CalculationMethodId =
  | 'Karachi'
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'NorthAmerica'
  | 'Egyptian'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'MoonsightingCommittee';

export type AsrMethodId = 'Hanafi' | 'Shafi';
export type CommunityPreferenceId = 'none' | 'sunni' | 'deobandi' | 'sunni-barelvi';
export type TemperatureUnit = 'C' | 'F';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  juzs: number[];
  startPage: number;
  endPage: number;
}

export interface JuzMeta {
  juz: number;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  startPage: number;
  endPage: number;
  ayahCount: number;
}

export interface PageMeta {
  page: number;
  juz: number;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
}

export interface QuranMeta {
  surahs: SurahMeta[];
  juzs: JuzMeta[];
  pages: PageMeta[];
  totalAyahs: number;
}

export interface AyahRecord {
  n: number; // numberInSurah
  g: number; // global ayah number 1..6236
  t: string; // Uthmani Arabic text
  j: number; // juz 1..30
  p: number; // page 1..604
  r: number; // ruku
  m: number; // manzil 1..7
  s: number; // 1 if sajda
}

export interface MushafSegment {
  s: number; // surah
  a: number; // ayah
  t: string; // Uthmani text or end medallion
  e?: number; // 1 if end-of-ayah marker
}

export type MushafLineEntry =
  | { type: 'surah_header'; s: number }
  | { type: 'bismillah'; s: number }
  | { type: 'line'; n: number; segs: MushafSegment[] };

export interface MushafPageData {
  p: number; // 1..604
  j: number; // juz 1..30
  m: number; // manzil 1..7
  r: number; // ruku
  surahs: number[];
  vCount: number;
  lines: MushafLineEntry[];
}

export interface Mushaf15LineDataset {
  edition: string;
  totalPages: number;
  totalAyahs: number;
  pages: Record<string, MushafPageData>;
}

export interface Reciter {
  id: string;
  name: string;
  nameAr: string;
  nameUr: string;
  origin: string;
  originUr: string;
  affiliationEn: string;
  affiliationUr: string;
  category: ReciterCategory;
  region: 'Makkah' | 'Madinah' | 'Pakistan' | 'Kuwait' | 'Egypt' | 'Saudi Arabia' | 'Yemen';
  style: string;
  mode: 'ayah-and-surah' | 'surah-only' | 'urdu-translation';
  everyAyahFolder?: string;
  surahBaseUrl?: string;
  bundledSurahs?: number[];
  sourceAttribution: string;
}

export interface AdhanTrack {
  id: string;
  category: AdhanCategory;
  name: string;
  nameAr: string;
  nameUr: string;
  muezzin: string;
  muezzinAr: string;
  muezzinUr: string;
  mosque: string;
  mosqueUr: string;
  prayerType: 'Regular Adhan' | 'Fajr Adhan';
  durationLabel: string;
  durationSeconds: number;
  localUrl?: string;
  remoteUrl: string;
  androidRawSound: string;
  downloadPermitted: boolean;
  licenseLabel: string;
  source: string;
  details: string;
}

export interface LastReadState {
  surah: number;
  ayah: number;
  page: number;
  juz: number;
  updatedAt: string;
}

export interface ReadingGoalState {
  dailyAyahTarget: number;
  todayAyahsRead: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalAyahsRead: number;
}

export interface LocationConfig {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  mode: 'auto' | 'manual';
}

export interface PrayerReminderConfig {
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  playAdhanAudio: boolean;
  adhanVolume: number; // 0..1
  muted: boolean;
  perPrayerAdhan: Record<PrayerKey, string>;
}

export interface AppPreferences {
  language: UiLanguage;
  theme: ThemeMode;
  readerTheme: ReaderPaperTheme;
  readerBrightness: number; // 0.55..1.0
  readingMode: ReadingMode;
  mushafDisplayMode: MushafDisplayMode;
  showUrduTranslation: boolean;
  showEnglishTranslation: boolean;
  showTafsir: boolean;
  urduEdition: UrduTranslationEdition;
  mushafZoom: number; // 0.8..1.4
  translationEdition: TranslationEdition;
  tafsirEdition: TafsirEdition;
  arabicFontSize: number; // 20..44 px
  arabicLineHeight: number; // 1.7..2.8
  urduFontSize: number; // 15..30 px
  mushafView: 'ayah-cards' | 'mushaf-flow';
  selectedReciterId: string;
  favoriteReciterIds: string[];
  audioTranslationReciterId: string | null;
  calculationMethod: CalculationMethodId;
  asrMethod: AsrMethodId;
  communityPreference: CommunityPreferenceId;
  temperatureUnit: TemperatureUnit;
  hijriOffset: number; // -2..+2
  adhanId: string;
  favoriteAdhanIds: string[];
  prayerReminders: PrayerReminderConfig;
  location: LocationConfig;
  tasbeehVibration: boolean;
}

export interface BookmarkItem {
  id: string;
  kind: 'ayah' | 'surah' | 'dua' | 'position';
  surahNumber?: number;
  ayahNumber?: number;
  refId: string;
  title: string;
  note?: string;
  createdAt: string;
}

export interface ReadingHistoryItem {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  juzNumber: number;
  pageNumber: number;
  readAt: string;
}

export interface TasbeehCounter {
  key: string;
  titleAr: string;
  titleUr: string;
  titleEn: string;
  targetCount: number;
  currentCount: number;
  totalCount: number;
  isCustom?: boolean;
  updatedAt: string;
}

export interface RamadanDayLog {
  fasted: boolean;
  taraweeh: boolean;
  quranPages: number;
  dhikr: boolean;
  sadaqah: boolean;
}

export interface RamadanTrackerState {
  hijriYear: number;
  days: Record<number, RamadanDayLog>;
}

export interface AudioResumeState {
  reciterId: string;
  surah: number;
  ayah: number;
  playbackMode: 'ayah' | 'surah';
  currentTime: number;
  updatedAt: string;
}

export interface SyncStatus {
  state: 'guest' | 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  lastSyncedAt: string | null;
  errorMessage?: string;
}
