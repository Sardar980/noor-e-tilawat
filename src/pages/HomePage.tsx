import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Headphones,
  Heart,
  Play,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { AUTHENTIC_DUAS, AUTHENTIC_HADITHS, CITY_PRESETS } from '../data/islamicContent';
import { SPECIAL_SELECTIONS } from '../data/specialSurahs';
import {
  calculatePrayerSchedule,
  formatCountdown,
  formatPrayerTime,
  getHijriDate,
} from '../services/prayerService';
import { loadQuranUthmani, loadTranslation } from '../services/quranData';

const DAILY_AYAH_REFS: Array<{ surah: number; ayah: number }> = [
  { surah: 2, ayah: 152 },
  { surah: 2, ayah: 286 },
  { surah: 3, ayah: 139 },
  { surah: 13, ayah: 28 },
  { surah: 14, ayah: 7 },
  { surah: 16, ayah: 97 },
  { surah: 29, ayah: 69 },
  { surah: 39, ayah: 53 },
  { surah: 55, ayah: 13 },
  { surah: 65, ayah: 3 },
  { surah: 94, ayah: 5 },
  { surah: 94, ayah: 6 },
];

export function HomePage() {
  const {
    meta,
    preferences,
    lastRead,
    readingGoal,
    openQuran,
    openTool,
    setActiveTab,
    showToast,
  } = useApp();
  const { playSurah, resumeState, resumeLastAudio } = useAudio();

  const isUr = preferences.language === 'ur';
  const [now, setNow] = useState(() => new Date());
  const [dailyAyah, setDailyAyah] = useState<{
    surah: number;
    ayah: number;
    arabic: string;
    urdu: string;
    english: string;
    surahName: string;
  } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dayOfYear = useMemo(() => {
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / 86400000);
  }, [now]);

  const schedule = useMemo(
    () =>
      calculatePrayerSchedule(
        preferences.location,
        now,
        preferences.calculationMethod,
        preferences.asrMethod
      ),
    [preferences.location, now.getDate(), preferences.calculationMethod, preferences.asrMethod]
  );

  const cityTimeZone = useMemo(
    () => CITY_PRESETS.find((c) => c.city === preferences.location.city)?.timeZone,
    [preferences.location.city]
  );

  const hijri = useMemo(
    () => getHijriDate(now, preferences.hijriOffset),
    [now.getDate(), preferences.hijriOffset]
  );

  const dailyDua = AUTHENTIC_DUAS[dayOfYear % AUTHENTIC_DUAS.length];
  const dailyHadith = AUTHENTIC_HADITHS[dayOfYear % AUTHENTIC_HADITHS.length];
  const dailyRef = DAILY_AYAH_REFS[dayOfYear % DAILY_AYAH_REFS.length];

  useEffect(() => {
    let active = true;
    Promise.all([
      loadQuranUthmani(),
      loadTranslation('ur.jalandhry'),
      loadTranslation('en.sahih'),
    ])
      .then(([uthmani, ur, en]) => {
        if (!active) return;
        const sKey = String(dailyRef.surah);
        const ayahObj = uthmani[sKey]?.[dailyRef.ayah - 1];
        if (!ayahObj) return;
        setDailyAyah({
          surah: dailyRef.surah,
          ayah: dailyRef.ayah,
          arabic: ayahObj.t,
          urdu: ur[sKey]?.[dailyRef.ayah - 1] || '',
          english: en[sKey]?.[dailyRef.ayah - 1] || '',
          surahName: meta?.surahs[dailyRef.surah - 1]?.englishName || `Surah ${dailyRef.surah}`,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [dailyRef.surah, dailyRef.ayah, meta]);

  const lastSurahMeta = meta?.surahs[(lastRead.surah || 1) - 1];
  const goalPct = Math.min(100, Math.round((readingGoal.todayAyahsRead / Math.max(1, readingGoal.dailyAyahTarget)) * 100));

  const shareText = async (title: string, text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast(isUr ? 'کلپ بورڈ پر کاپی ہو گیا' : 'Copied to clipboard with reference.');
      }
    } catch {
      // User dismissed share
    }
  };

  const quickTools = [
    {
      id: 'qt-quran',
      titleEn: 'Complete Quran',
      titleUr: 'مکمل قرآنِ مجید',
      subEn: '114 Surahs • 30 Paras',
      subUr: '۱۱۴ سورتیں • ۳۰ پارے',
      icon: <BookOpen size={20} />,
      onClick: () => openQuran({ surah: lastRead.surah, ayah: lastRead.ayah, mode: 'surah' }),
    },
    {
      id: 'qt-special',
      titleEn: 'Popular Surahs',
      titleUr: 'منتخب سورتیں',
      subEn: 'Yaseen, Rahman, Mulk...',
      subUr: 'یٰس، الرحمٰن، الملک، منزل',
      icon: <Sparkles size={20} />,
      onClick: () => openTool('special'),
    },
    {
      id: 'qt-audio',
      titleEn: 'Audio Tilawat',
      titleUr: 'آڈیو تلاوت',
      subEn: '12 Verified Qaris',
      subUr: '۱۲ مستند قراء کرام',
      icon: <Headphones size={20} />,
      onClick: () => setActiveTab('audio'),
    },
    {
      id: 'qt-prayer',
      titleEn: 'Prayer & Adhan',
      titleUr: 'اوقاتِ نماز و اذان',
      subEn: `${preferences.location.city} Timetable`,
      subUr: `${preferences.location.city} کے اوقات`,
      icon: <Clock size={20} />,
      onClick: () => openTool('prayer'),
    },
    {
      id: 'qt-qibla',
      titleEn: 'Qibla Compass',
      titleUr: 'قبلہ نما کمپاس',
      subEn: 'Kaaba Direction',
      subUr: 'خانہ کعبہ کی سمت',
      icon: <Compass size={20} />,
      onClick: () => openTool('qibla'),
    },
    {
      id: 'qt-calendar',
      titleEn: 'Hijri Calendar',
      titleUr: 'ہجری کیلنڈر',
      subEn: 'Ramadan & Events',
      subUr: 'رمضان اور اسلامی تاریخیں',
      icon: <Calendar size={20} />,
      onClick: () => openTool('calendar'),
    },
    {
      id: 'qt-tasbeeh',
      titleEn: 'Digital Tasbeeh',
      titleUr: 'ڈیجیٹل تسبیح',
      subEn: 'Dhikr Counter',
      subUr: 'تسبیح و اذکار کاؤنٹر',
      icon: <Heart size={20} />,
      onClick: () => openTool('tasbeeh'),
    },
    {
      id: 'qt-asma',
      titleEn: 'Asma-ul-Husna',
      titleUr: 'اسماء الحسنیٰ',
      subEn: '99 Names of Allah',
      subUr: 'اللہ کے ۹۹ مبارک نام',
      icon: <Star size={20} />,
      onClick: () => openTool('asma'),
    },
  ];

  const prayerStrip = [
    { key: 'Fajr', ur: 'فجر', time: schedule.fajr },
    { key: 'Sunrise', ur: 'طلوع', time: schedule.sunrise },
    { key: 'Dhuhr', ur: 'ظہر', time: schedule.dhuhr },
    { key: 'Asr', ur: 'عصر', time: schedule.asr },
    { key: 'Maghrib', ur: 'مغرب', time: schedule.maghrib },
    { key: 'Isha', ur: 'عشاء', time: schedule.isha },
  ];

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Luxury Emerald Mosque Hero */}
      <section className="emerald-hero">
        <img src="/assets/hero-banner.webp" alt="" className="emerald-hero-bg" />
        <div className="emerald-hero-overlay" />
        <div className="emerald-hero-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span className="font-arabic" style={{ color: 'var(--gold-400)', fontSize: '1.15rem' }}>
                  السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ
                </span>
              </div>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.45rem, 3.2vw, 2.05rem)', fontWeight: 700, letterSpacing: '-0.01em', display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px 14px' }}>
                <span className="font-urdu" style={{ color: 'var(--gold-400)' }}>
                  نورِ تلاوت
                </span>
                <span className="font-display" style={{ fontSize: '0.92em', letterSpacing: '0.08em' }}>
                  NOOR-E-TILAWAT
                </span>
              </h1>
              <p className="font-urdu" style={{ margin: '2px 0 10px', color: 'rgba(250, 246, 236, 0.85)', fontSize: '0.98rem' }}>
                قرآن، تلاوت، اذان اور روحانی رہنمائی
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.82rem', color: 'rgba(250, 246, 236, 0.86)' }}>
                <span>{hijri.formattedEn}</span>
                <span>•</span>
                <span className="font-urdu" style={{ lineHeight: 1.5 }}>{hijri.formattedAr}</span>
                <span>•</span>
                <span>
                  {now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
            </div>

            {/* Next Prayer Countdown Pill */}
            <div
              onClick={() => openTool('prayer')}
              style={{
                cursor: 'pointer',
                padding: '14px 18px',
                borderRadius: 16,
                background: 'rgba(4, 29, 21, 0.72)',
                border: '1px solid rgba(223, 192, 113, 0.44)',
                minWidth: 215,
              }}
            >
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--gold-400)', fontWeight: 700 }}>
                {isUr ? 'اگلی نماز' : 'Next Prayer'} • {preferences.location.city}
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 4 }}>
                <span style={{ fontSize: '1.22rem', fontWeight: 700 }}>{schedule.nextPrayer}</span>
                <span style={{ fontSize: '1rem', color: 'var(--gold-400)', fontWeight: 700 }}>
                  {formatPrayerTime(schedule.nextPrayerTime, cityTimeZone)}
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'rgba(250, 246, 236, 0.82)', marginTop: 3 }}>
                {isUr ? 'باقی وقت:' : 'Starts in'}{' '}
                <strong style={{ fontVariantNumeric: 'tabular-nums', color: '#ffffff' }}>
                  {formatCountdown(schedule.nextPrayerTime, now)}
                </strong>
              </div>
            </div>
          </div>

          {/* 6-Prayer Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))',
              gap: 8,
              marginTop: 18,
            }}
          >
            {prayerStrip.map((p) => {
              const isNext = schedule.nextPrayer === p.key;
              return (
                <div key={p.key} className={`prayer-tile ${isNext ? 'next' : ''}`}>
                  <span style={{ fontSize: '0.73rem', color: isNext ? 'var(--gold-400)' : 'rgba(250,246,236,0.75)', fontWeight: 600 }}>
                    {isUr ? p.ur : p.key}
                  </span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 700, marginTop: 3 }}>{formatPrayerTime(p.time, cityTimeZone)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Continue Reading + Daily Goal */}
      <section className="grid-2">
        <div className="card-gold" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="status-pill gold">{isUr ? 'تلاوت جاری رکھیں' : 'Continue Quran Reading'}</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {isUr ? `پارہ ${lastRead.juz} • صفحہ ${lastRead.page}` : `Para ${lastRead.juz} • Page ${lastRead.page}`}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.22rem' }}>
                  {lastSurahMeta ? `${lastSurahMeta.number}. ${lastSurahMeta.englishName}` : `Surah ${lastRead.surah}`}
                </h2>
                <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {isUr ? `آیت نمبر ${lastRead.ayah}` : `Last read at Ayah ${lastRead.ayah}`}
                  {lastSurahMeta ? ` / ${lastSurahMeta.ayahCount}` : ''}
                </p>
              </div>
              {lastSurahMeta && (
                <div className="font-arabic" style={{ fontSize: '1.55rem', color: 'var(--emerald-700)' }}>
                  {lastSurahMeta.name}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              id="btn-resume-reading"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => openQuran({ surah: lastRead.surah, ayah: lastRead.ayah, mode: 'surah' })}
            >
              <BookOpen size={17} />
              <span>{isUr ? 'تلاوت جاری رکھیں' : 'Resume Reading'}</span>
            </button>
            <button
              className="btn"
              onClick={() => (resumeState ? resumeLastAudio() : playSurah(lastRead.surah))}
            >
              <Play size={16} />
              <span>{isUr ? 'آڈیو سنیں' : 'Resume Audio'}</span>
            </button>
          </div>
        </div>

        {/* Daily Reading Goal */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div className="section-head" style={{ marginBottom: 8 }}>
              <div>
                <h2 className="section-title">{isUr ? 'روزانہ تلاوت کا ہدف' : 'Daily Reading Goal'}</h2>
                <p className="section-subtitle">
                  {isUr
                    ? `آج پڑھی گئی آیات: ${readingGoal.todayAyahsRead} / ${readingGoal.dailyAyahTarget}`
                    : `${readingGoal.todayAyahsRead} of ${readingGoal.dailyAyahTarget} Ayahs marked today`}
                </p>
              </div>
              <span className="status-pill gold">
                {readingGoal.streakDays} {isUr ? 'دن سلسلہ' : 'day streak'}
              </span>
            </div>
            <div className="progress-track" style={{ marginTop: 10 }}>
              <div className="progress-fill" style={{ width: `${goalPct}%` }} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <span>
              {isUr ? `مجموعی تلاوت: ${readingGoal.totalAyahsRead} آیات` : `Total logged: ${readingGoal.totalAyahsRead} Ayahs`}
            </span>
            <button className="btn btn-sm btn-ghost" onClick={() => openTool('bookmarks')}>
              {isUr ? 'بک مارکس اور ہسٹری' : 'Bookmarks & History'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Quick Access Grid */}
      <section>
        <div className="section-head">
          <div>
            <h2 className="section-title">{isUr ? 'فوری رسائی' : 'Explore Noor-e-Tilawat'}</h2>
            <p className="section-subtitle">
              {isUr ? 'قرآن، آڈیو، نماز، قبلہ اور روزانہ اذکار' : 'Complete Quran, Audio Recitations, Prayer Times & Daily Worship'}
            </p>
          </div>
        </div>
        <div className="grid-4">
          {quickTools.map((qt) => (
            <button key={qt.id} id={qt.id} className="tool-tile" onClick={qt.onClick}>
              <div className="tool-icon-wrap">{qt.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{isUr ? qt.titleUr : qt.titleEn}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{isUr ? qt.subUr : qt.subEn}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Popular Surahs & Daily Recitations */}
      <section>
        <div className="section-head">
          <div>
            <h2 className="section-title">{isUr ? 'مقبول سورتیں اور روزانہ وظائف' : 'Popular Surahs & Daily Recitations'}</h2>
            <p className="section-subtitle">
              {isUr ? 'مکمل قرآنی متن، اردو ترجمہ اور آف لائن تلاوت' : 'Open authentic Quranic text with audio and Urdu translation'}
            </p>
          </div>
          <button className="btn btn-sm" onClick={() => openTool('special')}>
            {isUr ? 'سب دیکھیں' : 'View All'} <ArrowRight size={14} />
          </button>
        </div>
        <div className="grid-3">
          {SPECIAL_SELECTIONS.slice(0, 6).map((sel) => (
            <div key={sel.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{isUr ? sel.titleUr : sel.titleEn}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {isUr ? sel.subtitleUr : sel.subtitleEn}
                  </div>
                </div>
                <span className="font-arabic" style={{ fontSize: '1.25rem', color: 'var(--gold-600)' }}>
                  {sel.titleAr}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-sm btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => openQuran({ surah: sel.primarySurah, mode: 'special', specialId: sel.id })}
                >
                  <BookOpen size={14} /> {isUr ? 'پڑھیں' : 'Read'}
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() => playSurah(sel.primarySurah)}
                  aria-label={`Listen to ${sel.titleEn}`}
                >
                  <Play size={14} /> {isUr ? 'سنیں' : 'Listen'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Daily Ayah, Daily Dua, and Daily Hadith */}
      <section className="grid-2">
        {/* Daily Quran Ayah */}
        <article className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <span className="status-pill gold">{isUr ? 'آج کی قرآنی آیت' : 'Daily Quran Ayah'}</span>
            {dailyAyah && (
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {dailyAyah.surahName} {dailyAyah.surah}:{dailyAyah.ayah}
              </span>
            )}
          </div>
          {dailyAyah ? (
            <>
              <div className="font-quran" style={{ fontSize: '1.55rem', textAlign: 'right' }}>
                {dailyAyah.arabic}
              </div>
              <div className="font-urdu" style={{ fontSize: '1.05rem', color: 'var(--text-primary)', textAlign: 'right' }}>
                {dailyAyah.urdu}
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{dailyAyah.english}</p>
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => openQuran({ surah: dailyAyah.surah, ayah: dailyAyah.ayah, mode: 'surah' })}
                >
                  {isUr ? 'سورۃ کھولیں' : 'Read in Surah'}
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    shareText(
                      `Quran ${dailyAyah.surah}:${dailyAyah.ayah}`,
                      `${dailyAyah.arabic}\n\n${dailyAyah.urdu}\n\n"${dailyAyah.english}"\n— Quran ${dailyAyah.surahName} (${dailyAyah.surah}:${dailyAyah.ayah}) | Noor-e-Tilawat`
                    )
                  }
                >
                  <Share2 size={14} /> {isUr ? 'شیئر' : 'Share'}
                </button>
              </div>
            </>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>Loading Daily Ayah from verified Uthmani Quran...</p>
          )}
        </article>

        {/* Daily Authentic Dua & Hadith */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <span className="status-pill online">{isUr ? 'آج کی مسنون دعا' : 'Daily Authentic Dua'}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{dailyDua.reference}</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{isUr ? dailyDua.titleUr : dailyDua.titleEn}</div>
            <div className="font-arabic" style={{ fontSize: '1.35rem', textAlign: 'right', lineHeight: 2 }}>
              {dailyDua.ar}
            </div>
            <div className="font-urdu" style={{ fontSize: '0.96rem', textAlign: 'right', color: 'var(--text-secondary)' }}>
              {dailyDua.ur}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn btn-sm btn-ghost" onClick={() => openTool('duas')}>
                {isUr ? 'مزید دعائیں اور اذکار' : 'All Duas & Azkar'} <ArrowRight size={14} />
              </button>
              <button
                className="btn btn-sm"
                onClick={() =>
                  shareText(
                    dailyDua.titleEn,
                    `${dailyDua.ar}\n\n${dailyDua.ur}\n\n${dailyDua.en}\n(${dailyDua.reference})`
                  )
                }
              >
                <Share2 size={14} />
              </button>
            </div>
          </article>

          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <span className="status-pill">{isUr ? 'آج کی مستند حدیث' : 'Daily Authentic Hadith'}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{dailyHadith.source}</span>
            </div>
            <div className="font-arabic" style={{ fontSize: '1.25rem', textAlign: 'right', lineHeight: 1.9 }}>
              {dailyHadith.ar}
            </div>
            <div className="font-urdu" style={{ fontSize: '0.95rem', textAlign: 'right', color: 'var(--text-primary)' }}>
              {dailyHadith.ur}
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              “{dailyHadith.en}” — <strong>{dailyHadith.narrator}</strong> ({dailyHadith.source})
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
