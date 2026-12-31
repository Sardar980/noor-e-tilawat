export interface ExternalYoutubeReference {
  title: string;
  reciterNote: string;
  url: string;
}

export interface BeautifulSurahEntry {
  surahNumber: number;
  titleAr: string;
  titleEn: string;
  titleUr: string;
  ayahCount: number;
  themeEn: string;
  themeUr: string;
  recommendedReciterIds: string[];
  externalYoutubeRefs?: ExternalYoutubeReference[];
}

/**
 * أَجْمَلُ التِّلَاوَات — AJMAL-UT-TILAWAT (The Most Beautiful Quran Recitations)
 * All in-app audio streams come from HTTP-200 verified authorized Quran audio libraries
 * (EveryAyah.com, QuranicAudio.com, MP3Quran.net). Supplied YouTube references are linked
 * strictly as external listening options — never downloaded, ripped, or redistributed.
 */
export const BEAUTIFUL_SURAH_COLLECTION: BeautifulSurahEntry[] = [
  {
    surahNumber: 55,
    titleAr: 'سُورَةُ الرَّحْمَٰنِ',
    titleEn: 'Surah Ar-Rahman',
    titleUr: 'سورۃ الرحمٰن',
    ayahCount: 78,
    themeEn: 'The Most Merciful — Reflections on Allah’s Countless Bounties',
    themeUr: 'اللہ تعالیٰ کی بے شمار نعمتوں اور رحمتوں کا دلکش بیان',
    recommendedReciterIds: ['sadaqat_ali', 'alafasy', 'yasser_dosari', 'maher', 'sudais', 'nasser_qatami', 'sudais_shuraim_urdu'],
    externalYoutubeRefs: [
      {
        title: 'Surah Ar-Rahman — Qari Syed Sadaqat Ali (YouTube Reference)',
        reciterNote: 'Qari Syed Sadaqat Ali — External YouTube Link',
        url: 'https://youtu.be/3Wcp094o2EE',
      },
      {
        title: 'Heart-Touching Surah Ar-Rahman Recitation (Zikrullah TV Reference)',
        reciterNote: 'External YouTube Listening Reference',
        url: 'https://youtu.be/tQHAwV9B8hQ',
      },
      {
        title: 'Heart-Touching Quran Recitation Reference (External YouTube)',
        reciterNote: 'External YouTube Listening Reference',
        url: 'https://youtu.be/EOy77foLSEU',
      },
    ],
  },
  {
    surahNumber: 36,
    titleAr: 'سُورَةُ يسٓ',
    titleEn: 'Surah Yaseen',
    titleUr: 'سورۃ یٰس',
    ayahCount: 83,
    themeEn: 'Heart of the Quran — Signs of Creation, Resurrection & Mercy',
    themeUr: 'قرآن کا دل — توحید، رسالت اور آخرت کی نشانیاں',
    recommendedReciterIds: ['alafasy', 'sadaqat_ali', 'sudais', 'maher', 'yasser_dosari', 'hudhaify', 'sudais_shuraim_urdu'],
  },
  {
    surahNumber: 67,
    titleAr: 'سُورَةُ الْمُلْكِ',
    titleEn: 'Surah Al-Mulk',
    titleUr: 'سورۃ الملک',
    ayahCount: 30,
    themeEn: 'The Sovereignty — Nightly Recitation Before Sleep',
    themeUr: 'بادشاہی — ہر رات سونے سے پہلے کی مسنون تلاوت',
    recommendedReciterIds: ['alafasy', 'yasser_dosari', 'maher', 'sadaqat_ali', 'idris_abkar', 'nasser_qatami'],
  },
  {
    surahNumber: 73,
    titleAr: 'سُورَةُ الْمُزَّمِّلِ',
    titleEn: 'Surah Al-Muzzammil',
    titleUr: 'سورۃ المزمل',
    ayahCount: 20,
    themeEn: 'The Enshrouded One — Night Prayer & Measured Tarteel',
    themeUr: 'قیام اللیل اور ٹھہر ٹھہر کر قرآن کی تلاوت کا حکم',
    recommendedReciterIds: ['alafasy', 'sadaqat_ali', 'yasser_dosari', 'minshawi', 'salah_budair'],
  },
  {
    surahNumber: 56,
    titleAr: 'سُورَةُ الْوَاقِعَةِ',
    titleEn: 'Surah Al-Waqiah',
    titleUr: 'سورۃ الواقعہ',
    ayahCount: 96,
    themeEn: 'The Inevitable — Evening Recitation of Provision & Gratitude',
    themeUr: 'شام کی بابرکت تلاوت — آخرت کے احوال اور اللہ کی قدرت',
    recommendedReciterIds: ['alafasy', 'sadaqat_ali', 'sudais', 'maher', 'ghamdi', 'sudais_shuraim_urdu'],
  },
  {
    surahNumber: 18,
    titleAr: 'سُورَةُ الْكَهْفِ',
    titleEn: 'Surah Al-Kahf',
    titleUr: 'سورۃ الکہف',
    ayahCount: 110,
    themeEn: 'The Cave — Friday Illumination & Stories of Faith',
    themeUr: 'جمعہ کے دن کی نورانی تلاوت اور اصحابِ کہف کے ایمان افروز واقعات',
    recommendedReciterIds: ['maher', 'yasser_dosari', 'alafasy', 'sadaqat_ali', 'sudais', 'bandar_baleelah'],
  },
  {
    surahNumber: 19,
    titleAr: 'سُورَةُ مَرْيَمَ',
    titleEn: 'Surah Maryam',
    titleUr: 'سورۃ مریم',
    ayahCount: 98,
    themeEn: 'Maryam — Serene Stories of Mercy, Zakariyya & Isa (AS)',
    themeUr: 'حضرت زکریا، حضرت مریم اور حضرت عیسیٰ علیہما السلام کے رقت آمیز واقعات',
    recommendedReciterIds: ['yasser_dosari', 'nasser_qatami', 'alafasy', 'sadaqat_ali', 'minshawi', 'idris_abkar'],
  },
  {
    surahNumber: 89,
    titleAr: 'سُورَةُ الْفَجْرِ',
    titleEn: 'Surah Al-Fajr',
    titleUr: 'سورۃ الفجر',
    ayahCount: 30,
    themeEn: 'The Dawn — The Contented Soul Returning to Its Lord',
    themeUr: 'نفسِ مطمئنہ کو اللہ کی طرف واپسی کی پکار',
    recommendedReciterIds: ['yasser_dosari', 'abdulbasit_murattal', 'sadaqat_ali', 'alafasy', 'hani_rifai'],
  },
  {
    surahNumber: 93,
    titleAr: 'سُورَةُ الضُّحَىٰ',
    titleEn: 'Surah Ad-Duha',
    titleUr: 'سورۃ الضحیٰ',
    ayahCount: 11,
    themeEn: 'The Morning Brightness — Divine Comfort & Hope',
    themeUr: 'تسلی، امید اور اللہ کی رحمت و عنایت کی خوشخبری',
    recommendedReciterIds: ['alafasy', 'sadaqat_ali', 'maher', 'minshawi', 'muhammad_ayyub'],
  },
];
