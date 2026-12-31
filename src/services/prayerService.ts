import {
  CalculationMethod,
  Coordinates,
  Madhab,
  Prayer,
  PrayerTimes,
  Qibla,
  type CalculationParameters,
} from 'adhan';
import type { AsrMethodId, CalculationMethodId, LocationConfig } from '../types';

export interface DailyPrayerSchedule {
  date: Date;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  sehriEnd: Date;
  iftar: Date;
  currentPrayer: string;
  nextPrayer: string;
  nextPrayerTime: Date;
}

export interface HijriDateInfo {
  day: number;
  month: number;
  monthNameEn: string;
  monthNameAr: string;
  year: number;
  formattedEn: string;
  formattedAr: string;
}

export interface IslamicEventInfo {
  hijriMonth: number;
  hijriDay: number;
  titleEn: string;
  titleUr: string;
  descriptionEn: string;
  descriptionUr: string;
  category: 'ramadan' | 'eid' | 'hajj' | 'sacred';
}

export const HIJRI_MONTHS: Array<{ num: number; en: string; ar: string; ur: string }> = [
  { num: 1, en: 'Muharram', ar: 'مُحَرَّم', ur: 'محرم الحرام' },
  { num: 2, en: 'Safar', ar: 'صَفَر', ur: 'صفر المظفر' },
  { num: 3, en: 'Rabi al-Awwal', ar: 'رَبِيعُ الأَوَّل', ur: 'ربیع الاول' },
  { num: 4, en: 'Rabi al-Thani', ar: 'رَبِيعُ الثَّانِي', ur: 'ربیع الثانی' },
  { num: 5, en: 'Jumada al-Ula', ar: 'جُمَادَى الأُولَى', ur: 'جمادی الاولیٰ' },
  { num: 6, en: 'Jumada al-Akhirah', ar: 'جُمَادَى الآخِرَة', ur: 'جمادی الثانیہ' },
  { num: 7, en: 'Rajab', ar: 'رَجَب', ur: 'رجب المرجب' },
  { num: 8, en: 'Sha’ban', ar: 'شَعْبَان', ur: 'شعبان المعظم' },
  { num: 9, en: 'Ramadan', ar: 'رَمَضَان', ur: 'رمضان المبارک' },
  { num: 10, en: 'Shawwal', ar: 'شَوَّال', ur: 'شوال المکرم' },
  { num: 11, en: 'Dhul Qi’dah', ar: 'ذُو القَعْدَة', ur: 'ذوالقعدہ' },
  { num: 12, en: 'Dhul Hijjah', ar: 'ذُو الحِجَّة', ur: 'ذوالحجہ' },
];

export const IMPORTANT_ISLAMIC_EVENTS: IslamicEventInfo[] = [
  {
    hijriMonth: 1,
    hijriDay: 1,
    titleEn: 'Islamic New Year (1 Muharram)',
    titleUr: 'یکم محرم — نیا اسلامی سال',
    descriptionEn: 'Beginning of the Hijri lunar calendar year.',
    descriptionUr: 'ہجری قمری سال کا آغاز۔',
    category: 'sacred',
  },
  {
    hijriMonth: 1,
    hijriDay: 10,
    titleEn: 'Day of Ashura (10 Muharram)',
    titleUr: 'یومِ عاشورہ (۱۰ محرم)',
    descriptionEn: 'Recommended Sunnah fasting day (along with 9th or 11th Muharram).',
    descriptionUr: 'یومِ عاشورہ — ۹ اور ۱۰ محرم کا روزہ مسنون ہے۔',
    category: 'sacred',
  },
  {
    hijriMonth: 3,
    hijriDay: 12,
    titleEn: '12 Rabi al-Awwal',
    titleUr: '۱۲ ربیع الاول',
    descriptionEn: 'Commemorated as the blessed birth month of Prophet Muhammad ﷺ.',
    descriptionUr: 'سیرت النبی ﷺ اور درود و سلام کا مبارک مہینہ۔',
    category: 'sacred',
  },
  {
    hijriMonth: 8,
    hijriDay: 15,
    titleEn: '15 Sha’ban',
    titleUr: '۱۵ شعبان المعظم',
    descriptionEn: 'Mid-Sha’ban — preparing spiritually for the upcoming month of Ramadan.',
    descriptionUr: 'رمضان المبارک کی روحانی تیاری اور استغفار کا وقت۔',
    category: 'sacred',
  },
  {
    hijriMonth: 9,
    hijriDay: 1,
    titleEn: 'First Day of Ramadan',
    titleUr: 'یکم رمضان المبارک',
    descriptionEn: 'Beginning of the blessed month of fasting and revelation of the Holy Quran.',
    descriptionUr: 'ماہِ صیام اور نزولِ قرآن کا بابرکت آغاز۔',
    category: 'ramadan',
  },
  {
    hijriMonth: 9,
    hijriDay: 27,
    titleEn: '27th Night of Ramadan (Odd Nights: Laylatul Qadr)',
    titleUr: '۲۷ رمضان (آخری عشرہ — لیلۃ القدر)',
    descriptionEn: 'Seek Laylatul Qadr in the odd nights of the last ten nights of Ramadan.',
    descriptionUr: 'آخری عشرے کی طاق راتوں میں لیلۃ القدر کی تلاش اور عبادت۔',
    category: 'ramadan',
  },
  {
    hijriMonth: 10,
    hijriDay: 1,
    titleEn: 'Eid-ul-Fitr (1 Shawwal)',
    titleUr: 'عید الفطر (یکم شوال)',
    descriptionEn: 'Festival marking the completion of Ramadan fasting; pay Fitrana before Eid prayer.',
    descriptionUr: 'رمضان کے روزوں کی تکمیل پر خوشی کا دن؛ نمازِ عید سے قبل صدقۃ الفطر ادا کریں۔',
    category: 'eid',
  },
  {
    hijriMonth: 12,
    hijriDay: 8,
    titleEn: 'Start of Hajj (8 Dhul Hijjah — Day of Tarwiyah)',
    titleUr: '۸ ذوالحجہ — ایامِ حج کا آغاز',
    descriptionEn: 'Pilgrims depart for Mina as the rites of Hajj begin.',
    descriptionUr: 'حجاج کرام منیٰ کی جانب روانہ ہوتے ہیں۔',
    category: 'hajj',
  },
  {
    hijriMonth: 12,
    hijriDay: 9,
    titleEn: 'Day of Arafah (9 Dhul Hijjah)',
    titleUr: 'یومِ عرفہ (۹ ذوالحجہ)',
    descriptionEn: 'Pinnacle of Hajj; fasting for non-pilgrims expiates sins of two years (Sahih Muslim 1162).',
    descriptionUr: 'وقوفِ عرفہ؛ غیر حجاج کے لیے اس دن کا روزہ دو سال کے گناہوں کا کفارہ ہے (صحیح مسلم ۱۱۶۲)۔',
    category: 'hajj',
  },
  {
    hijriMonth: 12,
    hijriDay: 10,
    titleEn: 'Eid-ul-Adha (10 Dhul Hijjah)',
    titleUr: 'عید الاضحیٰ (۱۰ ذوالحجہ)',
    descriptionEn: 'Festival of Sacrifice commemorating the devotion of Prophet Ibrahim (AS).',
    descriptionUr: 'سنتِ ابراہیمی اور قربانی کا عظیم دن۔',
    category: 'eid',
  },
];

export const CALCULATION_METHODS: Array<{ id: CalculationMethodId; labelEn: string; labelUr: string }> = [
  { id: 'Karachi', labelEn: 'University of Islamic Sciences, Karachi (Pakistan)', labelUr: 'جامعہ علومِ اسلامیہ کراچی (پاکستان)' },
  { id: 'MuslimWorldLeague', labelEn: 'Muslim World League (MWL)', labelUr: 'رابطہ عالمِ اسلامی (MWL)' },
  { id: 'UmmAlQura', labelEn: 'Umm al-Qura University, Makkah', labelUr: 'ام القریٰ یونیورسٹی، مکہ مکرمہ' },
  { id: 'NorthAmerica', labelEn: 'ISNA (North America)', labelUr: 'اسنا (شمالی امریکہ)' },
  { id: 'Egyptian', labelEn: 'Egyptian General Authority of Survey', labelUr: 'مصری جنرل اتھارٹی' },
  { id: 'Dubai', labelEn: 'Dubai / UAE', labelUr: 'دبئی / متحدہ عرب امارات' },
  { id: 'Kuwait', labelEn: 'Kuwait', labelUr: 'کویت' },
  { id: 'Qatar', labelEn: 'Qatar', labelUr: 'قطر' },
  { id: 'MoonsightingCommittee', labelEn: 'Moonsighting Committee Worldwide', labelUr: 'مون سائٹنگ کمیٹی' },
];

function buildParams(method: CalculationMethodId, asr: AsrMethodId): CalculationParameters {
  let params: CalculationParameters;
  switch (method) {
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'MoonsightingCommittee':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'MuslimWorldLeague':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }
  params.madhab = asr === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

function prayerEnumToName(p: string): string {
  switch (p) {
    case Prayer.Fajr:
      return 'Fajr';
    case Prayer.Sunrise:
      return 'Sunrise';
    case Prayer.Dhuhr:
      return 'Dhuhr';
    case Prayer.Asr:
      return 'Asr';
    case Prayer.Maghrib:
      return 'Maghrib';
    case Prayer.Isha:
      return 'Isha';
    default:
      return 'Fajr';
  }
}

export function calculatePrayerSchedule(
  location: LocationConfig,
  date: Date,
  method: CalculationMethodId,
  asr: AsrMethodId
): DailyPrayerSchedule {
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildParams(method, asr);
  const pt = new PrayerTimes(coords, date, params);

  const cur = pt.currentPrayer(date);
  let next = pt.nextPrayer(date);
  let nextTime = next !== Prayer.None ? pt.timeForPrayer(next) : null;

  if (!nextTime || next === Prayer.None) {
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowPt = new PrayerTimes(coords, tomorrow, params);
    next = Prayer.Fajr;
    nextTime = tomorrowPt.fajr;
  }

  const sehriEnd = new Date(pt.fajr.getTime() - 10 * 60 * 1000);

  return {
    date,
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    sehriEnd,
    iftar: pt.maghrib,
    currentPrayer: cur === Prayer.None ? 'Isha' : prayerEnumToName(cur),
    nextPrayer: prayerEnumToName(next),
    nextPrayerTime: nextTime,
  };
}

export function calculateMonthlySchedule(
  location: LocationConfig,
  year: number,
  monthIndex: number,
  method: CalculationMethodId,
  asr: AsrMethodId
): DailyPrayerSchedule[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const list: DailyPrayerSchedule[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    list.push(calculatePrayerSchedule(location, new Date(year, monthIndex, d, 12, 0, 0), method, asr));
  }
  return list;
}

export function getQiblaInfo(latitude: number, longitude: number): { bearing: number; distanceKm: number } {
  const coords = new Coordinates(latitude, longitude);
  const bearing = Qibla(coords);

  // Haversine distance to Holy Kaaba (21.422487° N, 39.826206° E)
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(21.422487 - latitude);
  const dLon = toRad(39.826206 - longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(latitude)) * Math.cos(toRad(21.422487)) * Math.sin(dLon / 2) ** 2;
  const distanceKm = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

  return { bearing: Math.round(bearing * 10) / 10, distanceKm };
}

export function formatPrayerTime(d: Date, timeZone?: string): string {
  try {
    return d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      ...(timeZone ? { timeZone } : {}),
    });
  } catch {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }
}

export function formatCountdown(targetDate: Date, now: Date = new Date()): string {
  const diffMs = Math.max(0, targetDate.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function getHijriDate(date: Date, offsetDays = 0): HijriDateInfo {
  const adjusted = new Date(date.getTime() + offsetDays * 86400000);
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value || 1448);
    const mInfo = HIJRI_MONTHS[(Math.max(1, Math.min(12, month)) - 1)] || HIJRI_MONTHS[0];
    return {
      day,
      month,
      monthNameEn: mInfo.en,
      monthNameAr: mInfo.ar,
      year,
      formattedEn: `${day} ${mInfo.en} ${year} AH`,
      formattedAr: `${day} ${mInfo.ur} ${year} ھ`,
    };
  } catch {
    // Fallback algorithmic Kuwaiti Hijri calculation if Intl islamic calendar unavailable
    const jd = Math.floor((adjusted.getTime() / 86400000) + 2440587.5);
    const l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    const l2 = l - 10631 * n + 354;
    const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
    const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const month = Math.floor((24 * l3) / 709);
    const day = l3 - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    const mInfo = HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))] || HIJRI_MONTHS[0];
    return {
      day,
      month,
      monthNameEn: mInfo.en,
      monthNameAr: mInfo.ar,
      year,
      formattedEn: `${day} ${mInfo.en} ${year} AH`,
      formattedAr: `${day} ${mInfo.ur} ${year} ھ`,
    };
  }
}

export function getMonthHijriGrid(year: number, monthIndex: number, offsetDays = 0) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const cells: Array<{
    gregorianDate: Date;
    gregorianDay: number;
    hijri: HijriDateInfo;
    events: IslamicEventInfo[];
  }> = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d, 12, 0, 0);
    const hijri = getHijriDate(dt, offsetDays);
    const events = IMPORTANT_ISLAMIC_EVENTS.filter(
      (ev) => ev.hijriMonth === hijri.month && ev.hijriDay === hijri.day
    );
    cells.push({ gregorianDate: dt, gregorianDay: d, hijri, events });
  }

  return { firstWeekday, cells };
}
