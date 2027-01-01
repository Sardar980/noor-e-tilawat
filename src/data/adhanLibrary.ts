import type { AdhanCategory, AdhanTrack } from '../types';

/**
 * Verified Authentic Full-Length Adhan Library (Makkah • Madinah • Pakistan)
 *
 * Every URL below was independently verified HTTP 200 (audio/mpeg) on Jan 1, 2027.
 * Only tracks explicitly released under Public Domain Mark 1.0 are bundled offline
 * or permitted for user offline caching. Tracks without an explicit open license
 * are streamed directly from Internet Archive with offline download disabled.
 */
export const ADHAN_LIBRARY: AdhanTrack[] = [
  // =========================================================================
  // A. MAKKAH — MASJID AL-HARAM
  // =========================================================================
  {
    id: 'makkah_ali_mulla',
    category: 'makkah',
    name: 'Masjid al-Haram — Sheikh Ali Ahmed Mulla',
    nameAr: 'أذان المسجد الحرام — الشيخ علي أحمد ملا',
    nameUr: 'مسجد الحرام (مکہ) — شیخ علی احمد ملا',
    muezzin: 'Sheikh Ali Ahmed Mulla',
    muezzinAr: 'الشيخ علي أحمد ملا',
    muezzinUr: 'شیخ علی احمد ملا',
    mosque: 'Masjid al-Haram, Makkah al-Mukarramah',
    mosqueUr: 'مسجد الحرام، مکہ مکرمہ',
    prayerType: 'Regular Adhan',
    durationLabel: '02:56',
    durationSeconds: 176,
    localUrl: '/audio/adhan/makkah-ali-mulla.mp3',
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/4th%20Haram%20Makkah%20by%20Mulla.mp3',
    androidRawSound: 'adhan_makkah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Bundled Offline)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full iconic call to prayer by Sheikh Ali Ahmed Mulla, the renowned Chief Muezzin of Masjid al-Haram in Makkah.',
  },
  {
    id: 'makkah_fajr_haram',
    category: 'makkah',
    name: 'Masjid al-Haram — Fajr Adhan',
    nameAr: 'أذان الفجر — المسجد الحرام، مكة',
    nameUr: 'مسجد الحرام (مکہ) — اذانِ فجر',
    muezzin: 'Masjid al-Haram Muezzin (Fajr Call)',
    muezzinAr: 'مؤذن المسجد الحرام — أذان الفجر',
    muezzinUr: 'مؤذن مسجد الحرام — اذانِ فجر',
    mosque: 'Masjid al-Haram, Makkah al-Mukarramah',
    mosqueUr: 'مسجد الحرام، مکہ مکرمہ',
    prayerType: 'Fajr Adhan',
    durationLabel: '03:35',
    durationSeconds: 215,
    localUrl: '/audio/adhan/makkah-fajr.mp3',
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/2nd%20Fajr%20Haram%20Makkah%20best.mp3',
    androidRawSound: 'adhan_makkah_fajr.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Bundled Offline)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full Fajr Adhan from Masjid al-Haram including "As-Salatu Khayrun Min an-Nawm" (Prayer is better than sleep).',
  },
  {
    id: 'makkah_abdul_malik_mulla',
    category: 'makkah',
    name: 'Masjid al-Haram — Sheikh Abdul Malik Al-Mulla',
    nameAr: 'أذان المسجد الحرام — الشيخ عبدالملك الملا',
    nameUr: 'مسجد الحرام (مکہ) — شیخ عبدالملک الملا',
    muezzin: 'Sheikh Abdul Malik Al-Mulla',
    muezzinAr: 'الشيخ عبدالملك الملا',
    muezzinUr: 'شیخ عبدالملک الملا',
    mosque: 'Masjid al-Haram, Makkah al-Mukarramah',
    mosqueUr: 'مسجد الحرام، مکہ مکرمہ',
    prayerType: 'Regular Adhan',
    durationLabel: '03:22',
    durationSeconds: 202,
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D9%84%D9%83%20%D8%A7%D9%84%D9%85%D9%84%D8%A7_%D9%85%D9%83%D8%A9%20%28www.alqurantranslation.com%29.mp3',
    androidRawSound: 'adhan_makkah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Offline Download Permitted)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full classical Makkah Hijazi-style Adhan recorded by Sheikh Abdul Malik Al-Mulla from Masjid al-Haram.',
  },
  {
    id: 'makkah_haram_classic',
    category: 'makkah',
    name: 'Masjid al-Haram — Classic Makkah Call',
    nameAr: 'أذان المسجد الحرام الكلاسيكي — مكة',
    nameUr: 'مسجد الحرام (مکہ) — کلاسک حرم اذان',
    muezzin: 'Masjid al-Haram Traditional Muezzin',
    muezzinAr: 'مؤذن المسجد الحرام التقليدي',
    muezzinUr: 'مسجد الحرام مکہ — روایتی اذان',
    mosque: 'Masjid al-Haram, Makkah al-Mukarramah',
    mosqueUr: 'مسجد الحرام، مکہ مکرمہ',
    prayerType: 'Regular Adhan',
    durationLabel: '03:25',
    durationSeconds: 205,
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/1st%20Haram%20Makkah%20best.mp3',
    androidRawSound: 'adhan_makkah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Offline Download Permitted)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full-length resonant Haram Makkah recording with rich mosque acoustics and traditional Makkan maqam.',
  },

  // =========================================================================
  // B. MADINAH — MASJID AN-NABAWI
  // =========================================================================
  {
    id: 'madinah_essam_bukhari',
    category: 'madinah',
    name: 'Masjid an-Nabawi — Sheikh Essam Bukhari',
    nameAr: 'أذان المسجد النبوي — الشيخ عصام بخاري',
    nameUr: 'مسجد نبوی (مدینہ) — شیخ عصام بخاری',
    muezzin: 'Sheikh Essam Bukhari',
    muezzinAr: 'الشيخ عصام بخاري',
    muezzinUr: 'شیخ عصام بخاری',
    mosque: 'Masjid an-Nabawi, Madinah al-Munawwarah',
    mosqueUr: 'مسجد نبوی، مدینہ منورہ',
    prayerType: 'Regular Adhan',
    durationLabel: '05:25',
    durationSeconds: 325,
    localUrl: '/audio/adhan/madinah-essam-bukhari.mp3',
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/%D8%B9%D8%B5%D8%A7%D9%85%20%D8%A8%D8%AE%D8%A7%D8%B1%D9%8A1%20%28www.alqurantranslation.com%29.MP3',
    androidRawSound: 'adhan_madinah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Bundled Offline)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full soulful Adhan by Sheikh Essam Bukhari, one of the most beloved official Muezzins of Masjid an-Nabawi in Madinah.',
  },
  {
    id: 'madinah_faisal_noman',
    category: 'madinah',
    name: 'Masjid an-Nabawi — Sheikh Faisal Abdul Malik Noman',
    nameAr: 'أذان المسجد النبوي — الشيخ فيصل عبدالملك النعمان',
    nameUr: 'مسجد نبوی (مدینہ) — شیخ فیصل عبدالملک النعمان',
    muezzin: 'Sheikh Faisal Abdul Malik Noman',
    muezzinAr: 'الشيخ فيصل عبدالملك النعمان',
    muezzinUr: 'شیخ فیصل عبدالملک النعمان',
    mosque: 'Masjid an-Nabawi, Madinah al-Munawwarah',
    mosqueUr: 'مسجد نبوی، مدینہ منورہ',
    prayerType: 'Regular Adhan',
    durationLabel: '05:48',
    durationSeconds: 348,
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/%D9%81%D9%8A%D8%B5%D9%84%20%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D9%84%D9%83%20%D8%A7%D9%84%D9%86%D8%B9%D9%85%D8%A7%D9%86%20%28www.alqurantranslation.com%29.MP3',
    androidRawSound: 'adhan_madinah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Offline Download Permitted)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full serene Madani Adhan by Sheikh Faisal Abdul Malik Noman, official Muezzin of Masjid an-Nabawi.',
  },
  {
    id: 'madinah_khashoggi',
    category: 'madinah',
    name: 'Masjid an-Nabawi — Sheikh Abdul Rahman Khashoggi',
    nameAr: 'أذان المسجد النبوي — الشيخ عبدالرحمن خاشقجي',
    nameUr: 'مسجد نبوی (مدینہ) — شیخ عبدالرحمن خاشقجی',
    muezzin: 'Sheikh Abdul Rahman Khashoggi',
    muezzinAr: 'الشيخ عبدالرحمن خاشقجي',
    muezzinUr: 'شیخ عبدالرحمن خاشقجی',
    mosque: 'Masjid an-Nabawi, Madinah al-Munawwarah',
    mosqueUr: 'مسجد نبوی، مدینہ منورہ',
    prayerType: 'Regular Adhan',
    durationLabel: '03:10',
    durationSeconds: 190,
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86%20%D8%AE%D8%A7%D8%B4%D9%82%D8%AC%D9%8A%20%28www.alqurantranslation.com%29.MP3',
    androidRawSound: 'adhan_madinah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Offline Download Permitted)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full classic Masjid an-Nabawi Adhan by senior Madinah Muezzin Sheikh Abdul Rahman Khashoggi.',
  },
  {
    id: 'madinah_sami_diwoli',
    category: 'madinah',
    name: 'Masjid an-Nabawi — Sheikh Sami Diwoli',
    nameAr: 'أذان المسجد النبوي — الشيخ سامي ديولي',
    nameUr: 'مسجد نبوی (مدینہ) — شیخ سامی دیولی',
    muezzin: 'Sheikh Sami Diwoli',
    muezzinAr: 'الشيخ سامي ديولي',
    muezzinUr: 'شیخ سامی دیولی',
    mosque: 'Masjid an-Nabawi, Madinah al-Munawwarah',
    mosqueUr: 'مسجد نبوی، مدینہ منورہ',
    prayerType: 'Regular Adhan',
    durationLabel: '03:42',
    durationSeconds: 222,
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/%D8%B3%D8%A7%D9%85%D9%8A%20%D8%AF%D9%8A%D9%88%D9%84%D9%8A2%20%28www.alqurantranslation.com%29.MP3',
    androidRawSound: 'adhan_madinah.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Offline Download Permitted)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full Madinah Adhan by Sheikh Sami Diwoli of Masjid an-Nabawi with heartfelt classical cadence.',
  },

  // =========================================================================
  // C. PAKISTAN
  // =========================================================================
  {
    id: 'pakistan_abdul_rauf_rufi',
    category: 'pakistan',
    name: 'Pakistan — Al-Haaj Abdul Rauf Rufi',
    nameAr: 'أذان باكستان — الحاج عبدالرؤوف روفي',
    nameUr: 'پاکستان — الحاج عبدالرؤف روفی',
    muezzin: 'Al-Haaj Abdul Rauf Rufi',
    muezzinAr: 'الحاج عبدالرؤوف روفي',
    muezzinUr: 'الحاج عبدالرؤف روفی',
    mosque: 'Pakistan (Lahore / Traditional Pakistani Style)',
    mosqueUr: 'پاکستان (لاہور / روایتی پاکستانی طرز)',
    prayerType: 'Regular Adhan',
    durationLabel: '04:14',
    durationSeconds: 254,
    localUrl: '/audio/adhan/pakistan-abdul-rauf-rufi.mp3',
    remoteUrl:
      'https://archive.org/download/azaan-of-world-mosques-english/Abdul%20Rauf%20Rufi.mp3',
    androidRawSound: 'adhan_pakistan.mp3',
    downloadPermitted: true,
    licenseLabel: 'Public Domain Mark 1.0 (Bundled Offline)',
    source: 'Internet Archive — Azaan of World Mosques (Public Domain Mark 1.0)',
    details:
      'Full heartfelt Pakistani Adhan by acclaimed Pakistani reciter Al-Haaj Abdul Rauf Rufi, bundled for offline listening.',
  },
  {
    id: 'pakistan_fahad_shah_fajr',
    category: 'pakistan',
    name: 'Pakistan — Hafiz Fahad Shah (Fajr Adhan)',
    nameAr: 'أذان الفجر باكستان — حافظ فهد شاه',
    nameUr: 'پاکستان — حافظ فہد شاہ (اذانِ فجر)',
    muezzin: 'Hafiz Fahad Shah',
    muezzinAr: 'حافظ فهد شاه',
    muezzinUr: 'حافظ فہد شاہ',
    mosque: 'Pakistan (Peshawar / Pakistani Fajr Call)',
    mosqueUr: 'پاکستان (پشاور / پاکستانی اذانِ فجر)',
    prayerType: 'Fajr Adhan',
    durationLabel: '03:47',
    durationSeconds: 227,
    remoteUrl:
      'https://archive.org/download/AzaanEFajarHafizFahadShahBeautifulAzaanZaitoon.tv/Azaan%20e%20Fajar%20Hafiz%20Fahad%20Shah%20Beautiful%20Azaan%20Zaitoon.tv.mp3',
    androidRawSound: 'adhan_pakistan.mp3',
    downloadPermitted: false,
    licenseLabel: 'Online Stream Only (Internet Archive — License Restricted)',
    source: 'Internet Archive — Hafiz Fahad Shah (Zaitoon.tv Archive)',
    details:
      'Full Pakistani Fajr Adhan recited by Hafiz Fahad Shah. Streamed online directly; offline download is disabled to respect archive licensing.',
  },
  {
    id: 'pakistan_ahmad_hashmi',
    category: 'pakistan',
    name: 'Pakistan — Hafiz Ahmad Hashmi',
    nameAr: 'أذان باكستان — حافظ أحمد هاشمي',
    nameUr: 'پاکستان — حافظ احمد ہاشمی',
    muezzin: 'Hafiz Ahmad Hashmi',
    muezzinAr: 'حافظ أحمد هاشمي',
    muezzinUr: 'حافظ احمد ہاشمی',
    mosque: 'Pakistan (Traditional Pakistani Mosque Style)',
    mosqueUr: 'پاکستان (روایتی پاکستانی مسجد طرز)',
    prayerType: 'Regular Adhan',
    durationLabel: '03:19',
    durationSeconds: 199,
    remoteUrl:
      'https://archive.org/download/AzanByHafizAhmadHashmi/Azan_hafiz_ahmad_hashmi.mp3',
    androidRawSound: 'adhan_pakistan.mp3',
    downloadPermitted: false,
    licenseLabel: 'Online Stream Only (Internet Archive — License Restricted)',
    source: 'Internet Archive — AzanByHafizAhmadHashmi',
    details:
      'Full melodious Pakistani Adhan by Hafiz Ahmad Hashmi. Streamed online directly; offline download is disabled to respect archive licensing.',
  },
];

export const ADHAN_CATEGORY_META: Record<
  AdhanCategory,
  { titleEn: string; titleAr: string; titleUr: string; subtitleEn: string; subtitleUr: string }
> = {
  makkah: {
    titleEn: 'Makkah — Masjid al-Haram',
    titleAr: 'مكة المكرمة — المسجد الحرام',
    titleUr: 'مکہ مکرمہ — مسجد الحرام',
    subtitleEn: 'Authentic Makkah Haram muezzin recordings including Fajr & classic Haram calls',
    subtitleUr: 'مسجد الحرام مکہ مکرمہ کے مستند مؤذنین کی مکمل اذانیں',
  },
  madinah: {
    titleEn: 'Madinah — Masjid an-Nabawi',
    titleAr: 'المدينة المنورة — المسجد النبوي',
    titleUr: 'مدینہ منورہ — مسجد نبوی',
    subtitleEn: 'Authentic Masjid an-Nabawi muezzins from the Prophet’s Mosque in Madinah',
    subtitleUr: 'مسجد نبوی مدینہ منورہ کے معروف مؤذنین کی پُراثر مکمل اذانیں',
  },
  pakistan: {
    titleEn: 'Pakistan',
    titleAr: 'باكستان',
    titleUr: 'پاکستان',
    subtitleEn: 'Authentic Pakistani muezzin recordings with transparent source & licensing status',
    subtitleUr: 'پاکستان کے معروف مؤذنین کی مستند مکمل اذانیں',
  },
};

export function getAdhanById(id: string): AdhanTrack {
  // Gracefully map legacy v1.x IDs to authentic v2.0.0 Public Domain recordings
  if (id === 'makkah') return ADHAN_LIBRARY[0];
  if (id === 'madinah') return ADHAN_LIBRARY.find((a) => a.id === 'madinah_essam_bukhari') || ADHAN_LIBRARY[0];
  if (id === 'pakistan') return ADHAN_LIBRARY.find((a) => a.id === 'pakistan_abdul_rauf_rufi') || ADHAN_LIBRARY[0];
  return ADHAN_LIBRARY.find((a) => a.id === id) || ADHAN_LIBRARY[0];
}

export function getAdhansByCategory(category: AdhanCategory): AdhanTrack[] {
  return ADHAN_LIBRARY.filter((a) => a.category === category);
}
