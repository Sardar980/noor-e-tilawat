import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  Headphones,
  Heart,
  Layers,
  LocateFixed,
  MapPin,
  Pause,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { AUTHENTIC_DUAS, AUTHENTIC_HADITHS, CITY_PRESETS } from '../data/islamicContent';
import { SEVEN_MANZILS } from '../data/manzils';
import { getReciterById, getRecitersByCategory, VERIFIED_ADHANS, VERIFIED_RECITERS } from '../data/reciters';
import {
  calculatePrayerSchedule,
  formatCountdown,
  formatPrayerTime,
  getHijriDate,
} from '../services/prayerService';
import { loadQuranUthmani, loadTranslation } from '../services/quranData';
import { formatLocalDateTime, formatTemperature } from '../services/weatherAndLocation';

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
    updatePreferences,
    lastRead,
    readingGoal,
    bookmarks,
    openQuran,
    openTool,
    openRoohCategory,
    setActiveTab,
    weather,
    locating,
    detectMyLocation,
    showToast,
  } = useApp();

  const {
    isPlaying,
    reciterId,
    playSurah,
    togglePlayPause,
    stopAudio,
    changeReciter,
    resumeState,
    resumeLastAudio,
  } = useAudio();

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

  // Quick Adhan sound preview on Home (separate from Quran Audio!)
  const adhanPreviewRef = useRef<HTMLAudioElement | null>(null);
  const [previewingAdhan, setPreviewingAdhan] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      window.clearInterval(id);
      if (adhanPreviewRef.current) adhanPreviewRef.current.pause();
    };
  }, []);

  const dayOfYear = useMemo(() => {
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / 86400000);
  }, [now]);

  const cityTimeZone = useMemo(
    () =>
      preferences.location.timeZone ||
      CITY_PRESETS.find((c) => c.city === preferences.location.city)?.timeZone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      'UTC',
    [preferences.location.city, preferences.location.timeZone]
  );

  const localClock = useMemo(() => formatLocalDateTime(now, cityTimeZone), [now, cityTimeZone]);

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
  const activeReciter = getReciterById(reciterId);
  const activeAdhan = VERIFIED_ADHANS.find((a) => a.id === preferences.adhanId) || VERIFIED_ADHANS[0];
  const goalPct = Math.min(100, Math.round((readingGoal.todayAyahsRead / Math.max(1, readingGoal.dailyAyahTarget)) * 100));
  const [startSurahChoice, setStartSurahChoice] = useState<number>(1);

  const toggleHomeAdhanPreview = () => {
    if (preferences.prayerReminders.muted) {
      showToast('Adhan audio is muted. Open Adhan Library to unmute.');
      return;
    }
    stopAudio();
    if (!adhanPreviewRef.current) {
      adhanPreviewRef.current = new Audio();
      adhanPreviewRef.current.addEventListener('ended', () => setPreviewingAdhan(false));
    }
    const el = adhanPreviewRef.current;
    if (previewingAdhan && !el.paused) {
      el.pause();
      setPreviewingAdhan(false);
      return;
    }
    el.src = activeAdhan.localUrl || activeAdhan.remoteUrl;
    el.volume = preferences.prayerReminders.adhanVolume;
    el.play()
      .then(() => setPreviewingAdhan(true))
      .catch(() => showToast('Unable to play Adhan preview.'));
  };

  const shareText = async (title: string, text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast(isUr ? 'کلپ بورڈ پر کاپی ہو گیا' : 'Copied to clipboard with reference.');
      }
    } catch {
      // dismissed
    }
  };

  const fivePrayers = [
    { key: 'Fajr', ur: 'فجر', time: schedule.fajr },
    { key: 'Dhuhr', ur: 'ظہر', time: schedule.dhuhr },
    { key: 'Asr', ur: 'عصر', time: schedule.asr },
    { key: 'Maghrib', ur: 'مغرب', time: schedule.maghrib },
    { key: 'Isha', ur: 'عشاء', time: schedule.isha },
  ];

  const featuredReciters = VERIFIED_RECITERS.filter((r) =>
    ['alafasy', 'sudais', 'shuraim', 'maher', 'sadaqat_ali'].includes(r.id)
  );

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* 1. LOCATION, LOCAL DATE/TIME, WEATHER + 2. NEXT PRAYER & 3. FIVE DAILY PRAYERS */}
      <section className="emerald-hero">
        <img src="/assets/hero-banner.webp" alt="" className="emerald-hero-bg" />
        <div className="emerald-hero-overlay" />
        <div className="emerald-hero-content">
          {/* Top Location, Local Clock & Live Weather Strip */}
          <div className="location-weather-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.86rem', color: 'var(--gold-400)' }}>
                <MapPin size={15} /> {preferences.location.city}, {preferences.location.country}
              </span>
              <span style={{ opacity: 0.45 }}>|</span>
              <span style={{ fontSize: '0.82rem', color: '#faf6ec' }}>
                {localClock.dayStr}, {localClock.dateStr}
              </span>
              <span style={{ opacity: 0.45 }}>|</span>
              <strong style={{ fontSize: '0.86rem', fontVariantNumeric: 'tabular-nums', color: '#ffffff' }}>
                {localClock.timeStr}
              </strong>
              <span style={{ fontSize: '0.73rem', color: 'rgba(250,246,236,0.72)' }}>({localClock.tzLabel})</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {/* Live Weather or Honest Unavailable State */}
              <div
                id="home-weather-badge"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(226,194,115,0.28)',
                  fontSize: '0.78rem',
                }}
              >
                {weather.loading ? (
                  <span>Checking weather...</span>
                ) : weather.data ? (
                  <>
                    <Cloud size={14} color="#e2c273" />
                    <strong>{formatTemperature(weather.data.temperatureC, preferences.temperatureUnit)}</strong>
                    <span style={{ opacity: 0.85 }}>
                      {isUr ? weather.data.conditionUr : weather.data.conditionEn}
                    </span>
                    <button
                      id="btn-toggle-temp-unit"
                      type="button"
                      onClick={() =>
                        updatePreferences({ temperatureUnit: preferences.temperatureUnit === 'C' ? 'F' : 'C' })
                      }
                      style={{
                        border: 'none',
                        background: 'rgba(226,194,115,0.22)',
                        color: '#e2c273',
                        borderRadius: 6,
                        padding: '1px 6px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                      }}
                      title="Toggle Celsius / Fahrenheit"
                    >
                      °{preferences.temperatureUnit === 'C' ? 'F' : 'C'}
                    </button>
                  </>
                ) : (
                  <>
                    <CloudOff size={13} color="#e2c273" />
                    <span style={{ opacity: 0.85 }}>
                      {weather.unavailableReason || 'Weather unavailable'}
                    </span>
                  </>
                )}
              </div>

              {/* Quick City Selector + GPS Detect */}
              <select
                id="home-city-select"
                aria-label="Change city"
                value={CITY_PRESETS.some((c) => c.city === preferences.location.city) ? preferences.location.city : '__custom__'}
                onChange={(e) => {
                  const preset = CITY_PRESETS.find((c) => c.city === e.target.value);
                  if (preset) {
                    updatePreferences({
                      location: {
                        city: preset.city,
                        country: preset.country,
                        latitude: preset.latitude,
                        longitude: preset.longitude,
                        timeZone: preset.timeZone,
                        mode: 'manual',
                      },
                      calculationMethod: preset.defaultMethod,
                    });
                    showToast(`Updated location & prayer times to ${preset.city}.`);
                  }
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: 9,
                  background: 'rgba(3,22,19,0.82)',
                  color: '#faf6ec',
                  border: '1px solid rgba(226,194,115,0.34)',
                  fontSize: '0.77rem',
                }}
              >
                {!CITY_PRESETS.some((c) => c.city === preferences.location.city) && (
                  <option value="__custom__">{preferences.location.city} (GPS)</option>
                )}
                {CITY_PRESETS.map((c) => (
                  <option key={`${c.city}-${c.country}`} value={c.city}>
                    {c.city}, {c.country}
                  </option>
                ))}
              </select>

              <button
                id="btn-home-gps"
                type="button"
                className="btn btn-sm btn-gold"
                style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                onClick={detectMyLocation}
                disabled={locating}
              >
                <LocateFixed size={13} /> {locating ? '...' : 'GPS'}
              </button>
            </div>
          </div>

          {/* Brand Greeting + Next Prayer Countdown */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div className="font-arabic" style={{ color: 'var(--gold-400)', fontSize: '1.12rem', marginBottom: 4 }}>
                السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ
              </div>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.42rem, 3.1vw, 2rem)', fontWeight: 700, display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px 14px' }}>
                <span className="font-urdu" style={{ color: 'var(--gold-400)' }}>نورِ تلاوت</span>
                <span className="font-display" style={{ fontSize: '0.92em', letterSpacing: '0.08em' }}>NOOR-E-TILAWAT</span>
              </h1>
              <p className="font-urdu" style={{ margin: '2px 0 8px', color: 'rgba(250, 246, 236, 0.86)', fontSize: '0.96rem' }}>
                قرآن، تلاوت، اذان اور روحانی رہنمائی
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.8rem', color: 'rgba(250, 246, 236, 0.84)' }}>
                <span>{hijri.formattedEn}</span>
                <span>•</span>
                <span className="font-urdu" style={{ lineHeight: 1.5 }}>{hijri.formattedAr}</span>
                <span>•</span>
                <span>Sunrise {formatPrayerTime(schedule.sunrise, cityTimeZone)}</span>
              </div>
            </div>

            {/* Next Prayer Countdown Card */}
            <div
              onClick={() => openTool('prayer')}
              style={{
                cursor: 'pointer',
                padding: '14px 18px',
                borderRadius: 16,
                background: 'rgba(3, 25, 21, 0.76)',
                border: '1px solid rgba(226, 194, 115, 0.45)',
                minWidth: 225,
              }}
            >
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--gold-400)', fontWeight: 700 }}>
                {isUr ? 'اگلی نماز' : 'Next Prayer'} • {preferences.asrMethod} Asr
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 4 }}>
                <span style={{ fontSize: '1.22rem', fontWeight: 700 }}>{schedule.nextPrayer}</span>
                <span style={{ fontSize: '1.02rem', color: 'var(--gold-400)', fontWeight: 700 }}>
                  {formatPrayerTime(schedule.nextPrayerTime, cityTimeZone)}
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'rgba(250, 246, 236, 0.84)', marginTop: 3 }}>
                {isUr ? 'باقی وقت:' : 'Remaining:'}{' '}
                <strong style={{ fontVariantNumeric: 'tabular-nums', color: '#ffffff' }}>
                  {formatCountdown(schedule.nextPrayerTime, now)}
                </strong>
              </div>
            </div>
          </div>

          {/* 5 Daily Prayer Times Strip + Adhan Controls */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))',
              gap: 8,
              marginTop: 16,
            }}
          >
            {fivePrayers.map((p) => {
              const isNext = schedule.nextPrayer === p.key;
              return (
                <div key={p.key} className={`prayer-tile ${isNext ? 'next' : ''}`}>
                  <span style={{ fontSize: '0.74rem', color: isNext ? 'var(--gold-400)' : 'rgba(250,246,236,0.76)', fontWeight: 600 }}>
                    {isUr ? p.ur : p.key}
                  </span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, marginTop: 3 }}>
                    {formatPrayerTime(p.time, cityTimeZone)}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
            <span style={{ fontSize: '0.78rem', color: 'rgba(250,246,236,0.82)' }}>
              <Bell size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Adhan: <strong>{activeAdhan.muezzin}</strong> ({preferences.prayerReminders.muted ? 'Muted' : 'Ready'})
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                id="btn-home-adhan-preview"
                type="button"
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(226,194,115,0.35)' }}
                onClick={toggleHomeAdhanPreview}
              >
                {previewingAdhan ? <Pause size={13} /> : <Volume2 size={13} />}
                <span>{previewingAdhan ? 'Stop Adhan' : 'Preview Adhan'}</span>
              </button>
              <button
                id="btn-home-adhan-library"
                type="button"
                className="btn btn-sm btn-gold"
                onClick={() => openTool('adhan')}
              >
                <Volume2 size={13} /> {isUr ? 'مکمل اذان لائبریری' : 'Adhan Library'}
              </button>
              <button
                id="btn-home-adhan-settings"
                type="button"
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#f3d782', borderColor: 'rgba(226,194,115,0.32)' }}
                onClick={() => openTool('prayer')}
              >
                <Bell size={13} /> {isUr ? 'اوقاتِ نماز' : 'Prayer Times'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CONTINUE READING (LAST READ) + START READING CARDS */}
      <section className="grid-2">
        <div id="home-last-read-card" className="card-gold" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span className="status-pill gold">{isUr ? 'آخری تلاوت • جاری رکھیں' : 'Last Read • Continue Reading'}</span>
              <span id="home-last-read-meta" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {isUr ? `پارہ ${lastRead.juz} • صفحہ ${lastRead.page}` : `Para ${lastRead.juz} • Page ${lastRead.page}`}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, gap: 10 }}>
              <div>
                <h2 id="home-last-read-surah" style={{ margin: 0, fontSize: '1.18rem' }}>
                  {lastSurahMeta ? `${lastSurahMeta.number}. ${lastSurahMeta.englishName}` : `Surah ${lastRead.surah}`}
                </h2>
                <p style={{ margin: '3px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  {isUr ? `آیت ${lastRead.ayah} • صفحہ ${lastRead.page} / ۶۰۴` : `Ayah ${lastRead.ayah} • Page ${lastRead.page} of 604`}
                </p>
              </div>
              {lastSurahMeta && (
                <div className="font-arabic" style={{ fontSize: '1.55rem', color: 'var(--emerald-700)' }}>
                  {lastSurahMeta.name}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              id="btn-resume-reading"
              className="btn btn-gold"
              style={{ flex: '1 1 160px' }}
              onClick={() => openQuran({ surah: lastRead.surah || 1, ayah: lastRead.ayah || 1, page: lastRead.page || 1, mode: 'mushaf' })}
            >
              <BookOpen size={16} />
              <span>{isUr ? 'تلاوت جاری رکھیں' : 'Continue Reading'}</span>
            </button>
            <button
              id="btn-home-full-mushaf"
              className="btn btn-primary"
              style={{ flex: '1 1 130px' }}
              onClick={() => openQuran({ surah: lastRead.surah || 1, ayah: lastRead.ayah || 1, mode: 'surah', openInReader: true })}
            >
              <FileText size={15} />
              <span>{isUr ? 'آیت وار ریڈر' : 'Verse Reader'}</span>
            </button>
            <button className="btn" onClick={() => (resumeState ? resumeLastAudio() : playSurah(lastRead.surah))}>
              <Play size={15} />
              <span>{isUr ? 'سنیں' : 'Listen'}</span>
            </button>
          </div>
        </div>

        {/* START READING & DAILY READING GOAL */}
        <div id="home-start-reading-card" className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div className="section-head" style={{ marginBottom: 6 }}>
              <div>
                <h2 className="section-title">{isUr ? 'تلاوت شروع کریں اور ہدف' : 'Start Reading & Daily Goal'}</h2>
                <p className="section-subtitle">
                  {readingGoal.todayAyahsRead} / {readingGoal.dailyAyahTarget} Ayahs today • {readingGoal.streakDays} day streak
                </p>
              </div>
              <span className="status-pill gold">{goalPct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${goalPct}%` }} />
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
              <select
                id="select-home-start-surah"
                className="select"
                style={{ flex: 1, fontSize: '0.82rem', padding: '7px 10px' }}
                value={startSurahChoice}
                onChange={(e) => setStartSurahChoice(Number(e.target.value))}
                aria-label="Choose starting Surah"
              >
                {(meta?.surahs || []).map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.englishName} (p.{s.startPage})
                  </option>
                ))}
              </select>
              <button
                id="btn-home-start-reading"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  const sm = meta?.surahs[startSurahChoice - 1];
                  openQuran({
                    surah: startSurahChoice,
                    ayah: 1,
                    page: sm?.startPage || 1,
                    mode: 'mushaf',
                  });
                }}
              >
                <BookOpen size={14} />
                <span>{isUr ? 'شروع کریں' : 'Start Reading'}</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              id="btn-home-114-surahs"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={() => openQuran({ surah: 1, mode: 'surah' })}
            >
              <BookOpen size={14} /> {isUr ? '۱۱۴ سورتیں' : 'Surah Index'}
            </button>
            <button
              id="btn-home-30-paras"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={() => openQuran({ surah: 1, mode: 'juz', juz: 1 })}
            >
              <Layers size={14} /> {isUr ? '۳۰ پارے' : 'Para Index'}
            </button>
            <button
              id="btn-home-bookmarks-quick"
              className="btn btn-sm"
              onClick={() => openTool('bookmarks')}
            >
              <Bookmark size={14} /> {isUr ? `بک مارکس (${bookmarks.length})` : `Bookmarks (${bookmarks.length})`}
            </button>
          </div>
        </div>
      </section>

      {/* COMPLETE ISLAMIC QUICK ACCESS DASHBOARD */}
      <section aria-label="Islamic Dashboard Shortcuts" className="home-quick-grid">
        {[
          { id: 'qa-quran', en: 'Quran Mushaf', ur: 'مکمل قرآن', icon: <BookOpen size={18} />, onClick: () => openQuran({ surah: lastRead.surah || 1, page: lastRead.page || 1, mode: 'mushaf' }) },
          { id: 'qa-listen', en: 'Listen Quran', ur: 'تلاوت سنیں', icon: <Headphones size={18} />, onClick: () => setActiveTab('audio') },
          { id: 'qa-adhan', en: 'Adhan Library', ur: 'اذان لائبریری', icon: <Volume2 size={18} />, onClick: () => openTool('adhan') },
          { id: 'qa-prayer', en: 'Prayer Times', ur: 'اوقاتِ نماز', icon: <Bell size={18} />, onClick: () => openTool('prayer') },
          { id: 'qa-qibla', en: 'Qibla', ur: 'قبلہ نما', icon: <Compass size={18} />, onClick: () => openTool('qibla') },
          { id: 'qa-tasbeeh', en: 'Tasbeeh', ur: 'تسبیح', icon: <Heart size={18} />, onClick: () => openTool('tasbeeh') },
          { id: 'qa-calendar', en: 'Hijri Calendar', ur: 'ہجری کیلنڈر', icon: <Calendar size={18} />, onClick: () => openTool('calendar') },
          { id: 'qa-settings', en: 'Settings', ur: 'ترتیبات', icon: <Star size={18} />, onClick: () => setActiveTab('settings') },
        ].map((item) => (
          <button key={item.id} id={item.id} className="home-quick-tile" onClick={item.onClick}>
            <span className="home-quick-icon">{item.icon}</span>
            <span>{isUr ? item.ur : item.en}</span>
          </button>
        ))}
      </section>

      {/* 5. PROMINENT MANZIL / منزل FEATURE CARD (ALL 7 MANZILS) */}
      <section id="home-manzil-section" className="manzil-feature-card">
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span className="status-pill gold" style={{ background: 'rgba(202,160,67,0.22)', color: 'var(--gold-400)' }}>
              <ShieldCheck size={13} /> {isUr ? 'قرآنِ مجید کی ۷ منازل' : '7 Classical Manzil Divisions'}
            </span>
            <h2 style={{ margin: '8px 0 4px', fontSize: '1.32rem', display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span className="font-urdu" style={{ color: 'var(--gold-400)' }}>منزل</span>
              <span>MANZIL — Complete 7-Day Quran Division</span>
            </h2>
            <p style={{ margin: 0, fontSize: '0.83rem', color: 'rgba(250, 245, 232, 0.85)', maxWidth: 660 }}>
              {isUr
                ? 'سات منازل (الفاتحہ تا الناس) عربی متن، اردو ترجمہ، بک مارکس اور آڈیو تلاوت کے ساتھ۔'
                : 'Read the complete Holy Quran in 7 verified Manzil sections with Uthmani Arabic, Urdu translation, bookmarks, and reciter audio.'}
            </p>
          </div>
          <button
            id="btn-home-open-manzil"
            className="btn btn-gold"
            onClick={() => openTool('manzil')}
          >
            <ShieldCheck size={16} /> {isUr ? 'مکمل منزل کھولیں' : 'Open All 7 Manzils'}
          </button>
        </div>

        <div className="manzil-pill-strip">
          {SEVEN_MANZILS.map((m) => (
            <button
              key={m.manzil}
              id={`btn-home-manzil-${m.manzil}`}
              className="manzil-pill-btn"
              onClick={() =>
                openQuran({
                  surah: m.startSurah,
                  ayah: 1,
                  mode: 'manzil',
                  manzil: m.manzil,
                  openInReader: true,
                })
              }
            >
              <strong>{isUr ? `منزل ${m.manzil}` : `Manzil ${m.manzil}`}</strong>{' '}
              <span style={{ opacity: 0.8 }}>({m.startSurah}–{m.endSurah})</span>
            </button>
          ))}
        </div>
      </section>

      {/* 11-15. ROOH-E-QURAN, HEART-TOUCHING RECITATIONS, MAKKAH, MADINAH & PAKISTANI QARIS */}
      <section id="home-reciters-showcase" className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="section-head" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="section-title">
              <Headphones size={17} style={{ display: 'inline', verticalAlign: '-3px', marginInlineEnd: 6, color: 'var(--emerald-700)' }} />
              {isUr ? 'روحِ قرآن • آڈیو تلاوت اور مستند قراء' : 'Rooh-e-Quran — Heart-Touching Recitations & Qaris'}
            </h2>
            <p className="section-subtitle">
              Active Qari: <strong>{activeReciter.name}</strong> ({activeReciter.affiliationEn})
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              id="btn-home-play-quran"
              className="btn btn-sm btn-primary"
              onClick={() => (isPlaying ? togglePlayPause() : playSurah(lastRead.surah || 1))}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{isPlaying ? 'Pause Tilawat' : 'Play Tilawat'}</span>
            </button>
            <button id="btn-home-all-reciters" className="btn btn-sm" onClick={() => setActiveTab('audio')}>
              All {VERIFIED_RECITERS.length} Reciters <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* 4 Dedicated Category Cards: Heart-Touching (Ajmal), Makkah, Madinah, Pakistani Qaris */}
        <div className="grid-4">
          <button
            id="btn-home-ajmal"
            className="reciter-category-card featured"
            onClick={() => openTool('ajmal')}
          >
            <span className="font-arabic" style={{ fontSize: '1.08rem', color: 'var(--gold-400)' }}>أَجْمَلُ التِّلَاوَاتِ</span>
            <strong style={{ fontSize: '0.92rem' }}>{isUr ? 'دلکش منتخب تلاوتیں' : 'Heart Touching Recitations'}</strong>
            <span style={{ fontSize: '0.74rem', opacity: 0.84 }}>Ar-Rahman, Yaseen, Mulk, Kahf</span>
          </button>

          <button
            id="btn-home-makkah-reciters"
            className="reciter-category-card"
            onClick={() => openRoohCategory('makkah')}
          >
            <span className="font-arabic" style={{ fontSize: '1.05rem', color: 'var(--emerald-700)' }}>مَكَّةَ الْمُكَرَّمَةِ</span>
            <strong style={{ fontSize: '0.92rem' }}>{isUr ? 'قراء مکہ مکرمہ' : 'Makkah Reciters'}</strong>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {getRecitersByCategory('makkah').length} Haram Imams (Sudais, Dosari, Maher)
            </span>
          </button>

          <button
            id="btn-home-madinah-reciters"
            className="reciter-category-card"
            onClick={() => openRoohCategory('madinah')}
          >
            <span className="font-arabic" style={{ fontSize: '1.05rem', color: 'var(--emerald-700)' }}>الْمَدِينَةِ الْمُنَوَّرَةِ</span>
            <strong style={{ fontSize: '0.92rem' }}>{isUr ? 'قراء مدینہ منورہ' : 'Madinah Reciters'}</strong>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {getRecitersByCategory('madinah').length} Nabawi Imams (Hudhaify, Budair)
            </span>
          </button>

          <button
            id="btn-home-pakistani-qaris"
            className="reciter-category-card"
            onClick={() => openRoohCategory('pakistan')}
          >
            <span className="font-arabic" style={{ fontSize: '1.05rem', color: 'var(--emerald-700)' }}>قُرَّاءُ بَاكِسْتَانَ</span>
            <strong style={{ fontSize: '0.92rem' }}>{isUr ? 'پاکستانی قراء کرام' : 'Pakistani Qaris'}</strong>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Qari Syed Sadaqat Ali, Shakir Qasmi & Urdu
            </span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {featuredReciters.map((r) => {
            const active = r.id === reciterId;
            return (
              <button
                key={r.id}
                className={`btn btn-sm ${active ? 'btn-gold' : ''}`}
                onClick={() => {
                  changeReciter(r.id);
                  showToast(`Switched Quran reciter to ${r.name}`);
                }}
              >
                <Volume2 size={13} /> {r.name} ({r.region})
              </button>
            );
          })}
        </div>
      </section>

      {/* 8–13. COMPACT ESSENTIAL ISLAMIC TOOLS GRID */}
      <section>
        <div className="section-head">
          <div>
            <h2 className="section-title">{isUr ? 'اسلامی ٹولز اور روزانہ عبادات' : 'Essential Islamic Tools'}</h2>
            <p className="section-subtitle">
              {isUr ? 'اذان، قبلہ، تسبیح، ہجری کیلنڈر، بک مارکس اور اسماء الحسنیٰ' : 'Adhan, Qibla, Tasbeeh, Hijri Calendar, Bookmarks, Duas & Asma-ul-Husna'}
            </p>
          </div>
          <button className="btn btn-sm" onClick={() => openTool('hub')}>
            {isUr ? 'تمام ٹولز' : 'All Tools'} <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid-4">
          {[
            { id: 'qt-prayer', titleEn: 'Adhan & Prayer', titleUr: 'اذان اور نماز', subEn: `${preferences.location.city} • 5 Prayers`, subUr: 'اوقات اور اذان', icon: <Bell size={19} />, onClick: () => openTool('prayer') },
            { id: 'qt-qibla', titleEn: 'Qibla Compass', titleUr: 'قبلہ نما کمپاس', subEn: 'Kaaba Direction', subUr: 'خانہ کعبہ کی سمت', icon: <Compass size={19} />, onClick: () => openTool('qibla') },
            { id: 'qt-tasbeeh', titleEn: 'Digital Tasbeeh', titleUr: 'ڈیجیٹل تسبیح', subEn: 'Dhikr & Haptics', subUr: 'تسبیح و اذکار', icon: <Heart size={19} />, onClick: () => openTool('tasbeeh') },
            { id: 'qt-calendar', titleEn: 'Hijri Calendar', titleUr: 'ہجری کیلنڈر', subEn: hijri.monthNameEn, subUr: 'رمضان اور تہوار', icon: <Calendar size={19} />, onClick: () => openTool('calendar') },
            { id: 'qt-bookmarks', titleEn: 'Bookmarks', titleUr: 'بک مارکس', subEn: `${bookmarks.length} Saved Items`, subUr: `${bookmarks.length} محفوظ`, icon: <Bookmark size={19} />, onClick: () => openTool('bookmarks') },
            { id: 'qt-special', titleEn: 'Popular Surahs', titleUr: 'منتخب سورتیں', subEn: 'Yaseen, Rahman, Mulk', subUr: 'یٰس، الرحمٰن، الملک', icon: <Sparkles size={19} />, onClick: () => openTool('special') },
            { id: 'qt-asma', titleEn: 'Asma-ul-Husna', titleUr: 'اسماء الحسنیٰ', subEn: '99 Names of Allah', subUr: 'اللہ کے ۹۹ نام', icon: <Star size={19} />, onClick: () => openTool('asma') },
            { id: 'qt-duas', titleEn: 'Duas & Azkar', titleUr: 'دعائیں اور اذکار', subEn: 'Morning & Evening', subUr: 'صبح و شام کے اذکار', icon: <BookOpen size={19} />, onClick: () => openTool('duas') },
          ].map((qt) => (
            <button key={qt.id} id={qt.id} className="tool-tile" onClick={qt.onClick}>
              <div className="tool-icon-wrap">{qt.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{isUr ? qt.titleUr : qt.titleEn}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isUr ? qt.subUr : qt.subEn}</div>
            </button>
          ))}
        </div>
      </section>

      {/* DAILY AYAH, DAILY DUA & DAILY HADITH */}
      <section className="grid-2">
        <article className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
              <div className="font-quran" style={{ fontSize: '1.5rem', textAlign: 'right' }}>
                {dailyAyah.arabic}
              </div>
              <div className="font-urdu" style={{ fontSize: '1.02rem', color: 'var(--text-primary)', textAlign: 'right' }}>
                {dailyAyah.urdu}
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{dailyAyah.english}</p>
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => openQuran({ surah: dailyAyah.surah, ayah: dailyAyah.ayah, mode: 'surah', openInReader: true })}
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
            <p style={{ color: 'var(--text-muted)' }}>Loading Daily Ayah...</p>
          )}
        </article>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <span className="status-pill online">{isUr ? 'آج کی مسنون دعا' : 'Daily Authentic Dua'}</span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{dailyDua.reference}</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{isUr ? dailyDua.titleUr : dailyDua.titleEn}</div>
            <div className="font-arabic" style={{ fontSize: '1.32rem', textAlign: 'right', lineHeight: 2 }}>
              {dailyDua.ar}
            </div>
            <div className="font-urdu" style={{ fontSize: '0.94rem', textAlign: 'right', color: 'var(--text-secondary)' }}>
              {dailyDua.ur}
            </div>
          </article>

          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <span className="status-pill">{isUr ? 'آج کی مستند حدیث' : 'Daily Authentic Hadith'}</span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{dailyHadith.source}</span>
            </div>
            <div className="font-arabic" style={{ fontSize: '1.22rem', textAlign: 'right', lineHeight: 1.9 }}>
              {dailyHadith.ar}
            </div>
            <div className="font-urdu" style={{ fontSize: '0.93rem', textAlign: 'right', color: 'var(--text-primary)' }}>
              {dailyHadith.ur}
            </div>
            <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              “{dailyHadith.en}” — <strong>{dailyHadith.narrator}</strong> ({dailyHadith.source})
            </p>
          </article>
        </div>
      </section>

      {/* PREMIUM DEVELOPER BRANDING FOOTER */}
      <BrandFooter />
    </div>
  );
}
