export interface ManzilDivision {
  manzil: number;
  titleEn: string;
  titleUr: string;
  titleAr: string;
  startSurah: number;
  endSurah: number;
  surahRangeEn: string;
  surahRangeUr: string;
  surahCount: number;
  ayahCount: number;
  startPage: number;
  endPage: number;
  weeklyDayEn: string;
  weeklyDayUr: string;
}

/**
 * Verified 7 Classical Manzil Divisions of the Holy Quran
 * Cross-verified against Tanzil / AlQuran.cloud `quran-uthmani.json` (`ayah.m` = 1..7)
 * Total: 114 Surahs, 6,236 Ayahs, 604 Pages (enables completing the Quran in 7 days).
 */
export const SEVEN_MANZILS: ManzilDivision[] = [
  {
    manzil: 1,
    titleEn: 'Manzil 1',
    titleUr: 'منزل اوّل (پہلی منزل)',
    titleAr: 'الْمَنْزِلُ الْأَوَّلُ',
    startSurah: 1,
    endSurah: 4,
    surahRangeEn: 'Al-Fatihah (1) – An-Nisa (4)',
    surahRangeUr: 'سورۃ الفاتحہ (۱) تا سورۃ النساء (۴)',
    surahCount: 4,
    ayahCount: 669,
    startPage: 1,
    endPage: 106,
    weeklyDayEn: 'Day 1 (Friday)',
    weeklyDayUr: 'پہلا دن (جمعہ)',
  },
  {
    manzil: 2,
    titleEn: 'Manzil 2',
    titleUr: 'منزل دوم (دوسری منزل)',
    titleAr: 'الْمَنْزِلُ الثَّانِي',
    startSurah: 5,
    endSurah: 9,
    surahRangeEn: 'Al-Ma’idah (5) – At-Tawbah (9)',
    surahRangeUr: 'سورۃ المائدہ (۵) تا سورۃ التوبہ (۹)',
    surahCount: 5,
    ayahCount: 695,
    startPage: 106,
    endPage: 207,
    weeklyDayEn: 'Day 2 (Saturday)',
    weeklyDayUr: 'دوسرا دن (ہفتہ)',
  },
  {
    manzil: 3,
    titleEn: 'Manzil 3',
    titleUr: 'منزل سوم (تیسری منزل)',
    titleAr: 'الْمَنْزِلُ الثَّالِثُ',
    startSurah: 10,
    endSurah: 16,
    surahRangeEn: 'Yunus (10) – An-Nahl (16)',
    surahRangeUr: 'سورۃ یونس (۱۰) تا سورۃ النحل (۱۶)',
    surahCount: 7,
    ayahCount: 665,
    startPage: 208,
    endPage: 281,
    weeklyDayEn: 'Day 3 (Sunday)',
    weeklyDayUr: 'تیسرا دن (اتوار)',
  },
  {
    manzil: 4,
    titleEn: 'Manzil 4',
    titleUr: 'منزل چہارم (چوتھی منزل)',
    titleAr: 'الْمَنْزِلُ الرَّابِعُ',
    startSurah: 17,
    endSurah: 25,
    surahRangeEn: 'Al-Isra (17) – Al-Furqan (25)',
    surahRangeUr: 'سورۃ الاسراء (۱۷) تا سورۃ الفرقان (۲۵)',
    surahCount: 9,
    ayahCount: 903,
    startPage: 282,
    endPage: 366,
    weeklyDayEn: 'Day 4 (Monday)',
    weeklyDayUr: 'چوتھا دن (پیر)',
  },
  {
    manzil: 5,
    titleEn: 'Manzil 5',
    titleUr: 'منزل پنجم (پانچویں منزل)',
    titleAr: 'الْمَنْزِلُ الْخَامِسُ',
    startSurah: 26,
    endSurah: 36,
    surahRangeEn: 'Ash-Shu’ara (26) – Yaseen (36)',
    surahRangeUr: 'سورۃ الشعراء (۲۶) تا سورۃ یٰس (۳۶)',
    surahCount: 11,
    ayahCount: 856,
    startPage: 367,
    endPage: 445,
    weeklyDayEn: 'Day 5 (Tuesday)',
    weeklyDayUr: 'پانچواں دن (منگل)',
  },
  {
    manzil: 6,
    titleEn: 'Manzil 6',
    titleUr: 'منزل ششم (چھٹی منزل)',
    titleAr: 'الْمَنْزِلُ السَّادِسُ',
    startSurah: 37,
    endSurah: 49,
    surahRangeEn: 'As-Saffat (37) – Al-Hujurat (49)',
    surahRangeUr: 'سورۃ الصافات (۳۷) تا سورۃ الحجرات (۴۹)',
    surahCount: 13,
    ayahCount: 842,
    startPage: 446,
    endPage: 517,
    weeklyDayEn: 'Day 6 (Wednesday)',
    weeklyDayUr: 'چھٹا دن (بدھ)',
  },
  {
    manzil: 7,
    titleEn: 'Manzil 7',
    titleUr: 'منزل ہفتم (ساتویں منزل)',
    titleAr: 'الْمَنْزِلُ السَّابِعُ',
    startSurah: 50,
    endSurah: 114,
    surahRangeEn: 'Qaf (50) – An-Nas (114)',
    surahRangeUr: 'سورۃ ق (۵۰) تا سورۃ الناس (۱۱۴)',
    surahCount: 65,
    ayahCount: 1606,
    startPage: 518,
    endPage: 604,
    weeklyDayEn: 'Day 7 (Thursday)',
    weeklyDayUr: 'ساتواں دن (جمعرات)',
  },
];
