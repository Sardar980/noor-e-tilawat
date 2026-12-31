import type { AdhanTrack, Reciter } from '../types';

export const BUNDLED_ALAFASY_SURAHS = [1, 36, 55, 56, 67, 73, 74, 109, 112, 113, 114];

export const VERIFIED_RECITERS: Reciter[] = [
  {
    id: 'alafasy',
    name: 'Mishary Rashid Alafasy',
    nameUr: 'مشارى راشد العفاسی',
    origin: 'Kuwait — Masjid al-Kabir',
    originUr: 'کویت — مسجد الکبیر',
    region: 'Kuwait',
    style: 'Murattal (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Alafasy_128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee',
    bundledSurahs: BUNDLED_ALAFASY_SURAHS,
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'sudais',
    name: 'Abdul Rahman Al-Sudais',
    nameUr: 'عبدالرحمٰن السدیس',
    origin: 'Makkah — Masjid al-Haram',
    originUr: 'مکہ مکرمہ — مسجد الحرام',
    region: 'Makkah',
    style: 'Murattal (192 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'shuraim',
    name: 'Saud Al-Shuraim',
    nameUr: 'سعود الشریم',
    origin: 'Makkah — Masjid al-Haram',
    originUr: 'مکہ مکرمہ — مسجد الحرام',
    region: 'Makkah',
    style: 'Murattal (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Saood_ash-Shuraym_128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/sa3ood_al-shuraym',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'maher',
    name: 'Maher Al-Muaiqly',
    nameUr: 'ماہر المعیقلی',
    origin: 'Makkah — Masjid al-Haram',
    originUr: 'مکہ مکرمہ — مسجد الحرام',
    region: 'Makkah',
    style: 'Murattal (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/maher_256',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'hudhaify',
    name: 'Ali Al-Hudhaify',
    nameUr: 'علی الحذیفی',
    origin: 'Madinah — Masjid an-Nabawi',
    originUr: 'مدینہ منورہ — مسجد نبوی',
    region: 'Madinah',
    style: 'Murattal (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Hudhaify_128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/huthayfi',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'ghamdi',
    name: 'Saad Al-Ghamdi',
    nameUr: 'سعد الغامدی',
    origin: 'Madinah / Dammam, Saudi Arabia',
    originUr: 'مدینہ منورہ / سعودی عرب',
    region: 'Madinah',
    style: 'Murattal',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Ghamadi_40kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/sa3d_al-ghaamidi/complete',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'sadaqat_ali',
    name: 'Qari Syed Sadaqat Ali',
    nameUr: 'قاری سید صداقت علی',
    origin: 'Pakistan (Complete 114 Surahs)',
    originUr: 'پاکستان (مکمل ۱۱۴ سورتیں)',
    region: 'Pakistan',
    style: 'Pakistani Murattal (Surah MP3)',
    mode: 'surah-only',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/sadaqat_ali',
    sourceAttribution: 'QuranicAudio.com',
  },
  {
    id: 'abdulbasit_murattal',
    name: 'Abdul Basit Abdul Samad',
    nameUr: 'عبدالباسط عبدالصمد (مرتل)',
    origin: 'Egypt — Murattal',
    originUr: 'مصر — مرتل',
    region: 'Egypt',
    style: 'Murattal (192 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/abdul_basit_murattal',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'abdulbasit_mujawwad',
    name: 'Abdul Basit (Mujawwad)',
    nameUr: 'عبدالباسط عبدالصمد (مجود)',
    origin: 'Egypt — Classic Mujawwad',
    originUr: 'مصر — کلاسک مجود',
    region: 'Egypt',
    style: 'Mujawwad (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Abdul_Basit_Mujawwad_128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/abdul_basit_murattal',
    sourceAttribution: 'EveryAyah.com',
  },
  {
    id: 'minshawi',
    name: 'Muhammad Siddiq Al-Minshawi',
    nameUr: 'محمد صدیق المنشاوی',
    origin: 'Egypt — Classic Murattal',
    originUr: 'مصر — مرتل',
    region: 'Egypt',
    style: 'Murattal (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'hussary',
    name: 'Mahmoud Khalil Al-Hussary',
    nameUr: 'محمود خلیل الحصری',
    origin: 'Egypt — Tajweed Reference',
    originUr: 'مصر — تجوید ریفرنس',
    region: 'Egypt',
    style: 'Murattal (128 kbps)',
    mode: 'ayah-and-surah',
    everyAyahFolder: 'Husary_128kbps',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree',
    sourceAttribution: 'EveryAyah.com & QuranicAudio.com',
  },
  {
    id: 'sudais_shuraim_urdu',
    name: 'Sudais & Shuraim + Urdu Translation',
    nameUr: 'سدیس و شریم مع اردو ترجمہ',
    origin: 'Makkah + Urdu Audio Translation',
    originUr: 'مکہ مکرمہ مع اردو ترجمہ',
    region: 'Pakistan',
    style: 'Arabic + Urdu Surah Audio',
    mode: 'surah-only',
    surahBaseUrl: 'https://download.quranicaudio.com/quran/sudais_and_shuraim_with_urdu',
    sourceAttribution: 'QuranicAudio.com',
  },
];

export const URDU_TRANSLATION_AUDIO_RECITERS: Reciter[] = [
  {
    id: 'urdu_farhat',
    name: 'Dr. Farhat Hashmi (Urdu Translation Audio)',
    nameUr: 'ڈاکٹر فرحت ہاشمی (اردو ترجمہ آڈیو)',
    origin: 'Pakistan — Ayah-by-Ayah Urdu Audio',
    originUr: 'پاکستان — آیت بہ آیت اردو ترجمہ',
    region: 'Pakistan',
    style: 'Urdu Translation Audio',
    mode: 'urdu-translation',
    everyAyahFolder: 'translations/urdu_farhat_hashmi',
    sourceAttribution: 'EveryAyah.com',
  },
  {
    id: 'urdu_shamshad',
    name: 'Shamshad Ali Khan (Urdu Translation Audio)',
    nameUr: 'شمشاد علی خان (اردو ترجمہ آڈیو)',
    origin: 'Pakistan — Ayah-by-Ayah Urdu Audio',
    originUr: 'پاکستان — آیت بہ آیت اردو ترجمہ',
    region: 'Pakistan',
    style: 'Urdu Translation Audio (46 kbps)',
    mode: 'urdu-translation',
    everyAyahFolder: 'translations/urdu_shamshad_ali_khan_46kbps',
    sourceAttribution: 'EveryAyah.com',
  },
];

export const VERIFIED_ADHANS: AdhanTrack[] = [
  {
    id: 'makkah',
    name: 'Masjid al-Haram (Makkah)',
    nameUr: 'اذان مسجد الحرام (مکہ مکرمہ)',
    muezzin: 'Makkah Al-Mukarramah Traditional Call',
    localUrl: '/audio/adhan/adhan-makkah.mp3',
    remoteUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
    source: 'AlAdhan.com Verified Adhan Archive (Bundled Offline)',
  },
  {
    id: 'madinah',
    name: 'Masjid an-Nabawi (Madinah)',
    nameUr: 'اذان مسجد نبوی (مدینہ منورہ)',
    muezzin: 'Madinah Al-Munawwarah Traditional Call',
    localUrl: '/audio/adhan/adhan-madinah.mp3',
    remoteUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    source: 'AlAdhan.com Verified Adhan Archive (Bundled Offline)',
  },
  {
    id: 'alafasy',
    name: 'Mishary Rashid Alafasy',
    nameUr: 'مشارى راشد العفاسی اذان',
    muezzin: 'Sheikh Mishary Rashid Alafasy',
    localUrl: '/audio/adhan/adhan-alafasy.mp3',
    remoteUrl: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
    source: 'AlAdhan.com Verified Adhan Archive (Bundled Offline)',
  },
  {
    id: 'aqsa',
    name: 'Masjid Al-Aqsa',
    nameUr: 'اذان مسجد اقصیٰ',
    muezzin: 'Al-Quds Traditional Call',
    localUrl: '/audio/adhan/adhan-aqsa.mp3',
    remoteUrl: 'https://cdn.aladhan.com/audio/adhans/a3.mp3',
    source: 'AlAdhan.com Verified Adhan Archive (Bundled Offline)',
  },
];

export function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export function getReciterById(id: string): Reciter {
  return (
    VERIFIED_RECITERS.find((r) => r.id === id) ||
    URDU_TRANSLATION_AUDIO_RECITERS.find((r) => r.id === id) ||
    VERIFIED_RECITERS[0]
  );
}

export function getAyahAudioUrl(reciter: Reciter, surah: number, ayah: number): string | null {
  if (!reciter.everyAyahFolder) return null;
  return `https://everyayah.com/data/${reciter.everyAyahFolder}/${pad3(surah)}${pad3(ayah)}.mp3`;
}

export function getSurahAudioUrl(reciter: Reciter, surah: number): { url: string; isBundled: boolean } | null {
  if (reciter.id === 'alafasy' && BUNDLED_ALAFASY_SURAHS.includes(surah)) {
    return { url: `/audio/surahs/alafasy-${pad3(surah)}.mp3`, isBundled: true };
  }
  if (!reciter.surahBaseUrl) return null;
  return { url: `${reciter.surahBaseUrl}/${pad3(surah)}.mp3`, isBundled: false };
}
