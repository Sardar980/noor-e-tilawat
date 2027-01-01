import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Pause,
  Play,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { openDB } from 'idb';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import {
  ADHAN_CATEGORY_META,
  ADHAN_LIBRARY,
  getAdhanById,
  getAdhansByCategory,
} from '../data/adhanLibrary';
import {
  checkNotificationPermissionStatus,
  isNativeAndroid,
  requestAdhanNotificationPermission,
  syncNativePrayerNotifications,
  type NotificationPermissionState,
} from '../services/adhanNotificationService';
import { calculatePrayerSchedule } from '../services/prayerService';
import type { AdhanCategory, AdhanTrack, PrayerKey } from '../types';

const PRAYER_LIST: Array<{ key: PrayerKey; en: string; ur: string }> = [
  { key: 'fajr', en: 'Fajr', ur: 'فجر' },
  { key: 'dhuhr', en: 'Dhuhr', ur: 'ظہر' },
  { key: 'asr', en: 'Asr', ur: 'عصر' },
  { key: 'maghrib', en: 'Maghrib', ur: 'مغرب' },
  { key: 'isha', en: 'Isha', ur: 'عشاء' },
];

async function getAdhanCacheDb() {
  return openDB('noor-e-tilawat-cache', 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('tafsir')) db.createObjectStore('tafsir');
      if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio');
      if (!db.objectStoreNames.contains('audioMeta')) db.createObjectStore('audioMeta', { keyPath: 'id' });
    },
  });
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AdhanLibraryPage() {
  const { preferences, updatePreferences, toggleFavoriteAdhan, showToast } = useApp();
  const { stopAudio: stopQuranAudio } = useAudio();
  const isUr = preferences.language === 'ur';

  const [category, setCategory] = useState<AdhanCategory | 'favorites'>('makkah');

  // Dedicated Adhan Audio Player State (strictly separate from Quran recitation AudioContext)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [activeTrack, setActiveTrack] = useState<AdhanTrack>(() =>
    getAdhanById(preferences.adhanId)
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(() => getAdhanById(preferences.adhanId).durationSeconds);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Offline cache state (ONLY for Public Domain Mark 1.0 permitted tracks)
  const [cachedIds, setCachedIds] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Notification permission & scheduling status
  const [permState, setPermState] = useState<NotificationPermissionState>('prompt');
  const [scheduleNote, setScheduleNote] = useState<string | null>(null);

  const schedule = useMemo(
    () =>
      calculatePrayerSchedule(
        preferences.location,
        new Date(),
        preferences.calculationMethod,
        preferences.asrMethod
      ),
    [preferences.location, preferences.calculationMethod, preferences.asrMethod]
  );

  useEffect(() => {
    checkNotificationPermissionStatus().then(setPermState).catch(() => {});
  }, []);

  // Load cached Public Domain Adhan IDs from IndexedDB
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const db = await getAdhanCacheDb();
        const map: Record<string, boolean> = {};
        for (const t of ADHAN_LIBRARY) {
          if (t.localUrl) {
            map[t.id] = true;
          } else if (t.downloadPermitted) {
            const blob = await db.get('audio', `adhan:${t.id}`);
            if (blob) map[t.id] = true;
          }
        }
        if (mounted) setCachedIds(map);
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    const el = new Audio();
    el.preload = 'metadata';
    audioRef.current = el;

    const onTime = () => setCurrentTime(el.currentTime || 0);
    const onMeta = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
    };
    const onPlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      setAudioError(null);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onError = () => {
      setIsPlaying(false);
      setIsBuffering(false);
      setAudioError(
        'Could not play this Adhan recording. Check your internet connection or select a bundled offline Adhan.'
      );
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('playing', onPlaying);
    el.addEventListener('pause', onPause);
    el.addEventListener('waiting', onWaiting);
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);

    return () => {
      el.pause();
      el.removeAttribute('src');
      el.load();
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('waiting', onWaiting);
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('error', onError);
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  // Keep volume synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = preferences.prayerReminders.muted
        ? 0
        : preferences.prayerReminders.adhanVolume;
    }
  }, [preferences.prayerReminders.adhanVolume, preferences.prayerReminders.muted]);

  const playTrack = async (track: AdhanTrack) => {
    const el = audioRef.current;
    if (!el) return;
    // Strictly keep Quran audio and Adhan audio separate
    stopQuranAudio();

    if (activeTrack.id === track.id && el.src) {
      if (isPlaying) {
        el.pause();
        return;
      }
      setAudioError(null);
      el.play().catch(() => setAudioError('Tap Play again to start Adhan audio.'));
      return;
    }

    setActiveTrack(track);
    setDuration(track.durationSeconds);
    setCurrentTime(0);
    setAudioError(null);
    setIsBuffering(true);

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    let playSrc = track.localUrl || track.remoteUrl;
    if (!track.localUrl && track.downloadPermitted) {
      try {
        const db = await getAdhanCacheDb();
        const cachedBlob = (await db.get('audio', `adhan:${track.id}`)) as Blob | undefined;
        if (cachedBlob) {
          blobUrlRef.current = URL.createObjectURL(cachedBlob);
          playSrc = blobUrlRef.current;
        }
      } catch {
        // fallback to remoteUrl
      }
    }

    el.pause();
    el.src = playSrc;
    el.volume = preferences.prayerReminders.muted ? 0 : preferences.prayerReminders.adhanVolume;
    try {
      await el.play();
    } catch {
      // Fallback to remoteUrl if localUrl somehow failed
      if (track.localUrl && playSrc === track.localUrl) {
        el.src = track.remoteUrl;
        try {
          await el.play();
          return;
        } catch {
          // handled below
        }
      }
      setIsBuffering(false);
      setIsPlaying(false);
      setAudioError('Unable to stream Adhan right now. Please check network connectivity or try an offline bundled Adhan.');
    }
  };

  const stopAdhanPlayer = () => {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
    setIsBuffering(false);
  };

  const seekAdhan = (val: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(val)) return;
    el.currentTime = val;
    setCurrentTime(val);
  };

  const handleDownloadOffline = async (track: AdhanTrack) => {
    if (!track.downloadPermitted) {
      showToast('Offline download is disabled for this recording to respect its archive license.');
      return;
    }
    if (track.localUrl) {
      showToast('This Public Domain Adhan is already bundled offline inside Noor-e-Tilawat.');
      return;
    }
    setDownloadingId(track.id);
    try {
      const resp = await fetch(track.remoteUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const db = await getAdhanCacheDb();
      await db.put('audio', blob, `adhan:${track.id}`);
      setCachedIds((prev) => ({ ...prev, [track.id]: true }));
      showToast(`Saved ${track.muezzin} Adhan for offline listening.`);
    } catch {
      showToast('Download failed. Please verify your internet connection.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRemoveCached = async (track: AdhanTrack) => {
    if (track.localUrl) return;
    try {
      const db = await getAdhanCacheDb();
      await db.delete('audio', `adhan:${track.id}`);
      setCachedIds((prev) => ({ ...prev, [track.id]: false }));
      showToast('Removed offline cached Adhan.');
    } catch {
      // ignore
    }
  };

  const handleRequestPermissionAndSync = async () => {
    const next = await requestAdhanNotificationPermission();
    setPermState(next);
    const res = await syncNativePrayerNotifications(
      schedule,
      preferences.prayerReminders,
      preferences.location.city,
      preferences.adhanId
    );
    setScheduleNote(res.note);
    showToast(
      next === 'granted'
        ? isUr
          ? 'اذان نوٹیفکیشن کی اجازت مل گئی'
          : 'Notification permission granted and prayer schedule synced.'
        : isUr
        ? 'نوٹیفکیشن کی اجازت نہیں ملی'
        : 'Notification permission was not granted.'
    );
  };

  const handleSyncSchedule = async (nextReminders = preferences.prayerReminders) => {
    const res = await syncNativePrayerNotifications(
      schedule,
      nextReminders,
      preferences.location.city,
      preferences.adhanId
    );
    setScheduleNote(res.note);
  };

  const displayedTracks = useMemo(() => {
    if (category === 'favorites') {
      return ADHAN_LIBRARY.filter((t) => (preferences.favoriteAdhanIds || []).includes(t.id));
    }
    return getAdhansByCategory(category);
  }, [category, preferences.favoriteAdhanIds]);

  const defaultAdhan = getAdhanById(preferences.adhanId);
  const activeIsFavorite = (preferences.favoriteAdhanIds || []).includes(activeTrack.id);

  return (
    <div id="adhan-library-page" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* PREMIUM HEADER & ACTIVE ADHAN PLAYER */}
      <section className="emerald-hero">
        <div className="emerald-hero-overlay" />
        <div className="emerald-hero-content" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <span className="pill gold" style={{ marginBottom: 8 }}>
                {isUr ? 'مکمل اذان لائبریری • مکہ • مدینہ • پاکستان' : 'Complete Adhan Library • Makkah • Madinah • Pakistan'}
              </span>
              <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#fff' }}>
                {isUr ? 'مستند اذان پلیئر اور اوقاتِ نماز الرٹس' : 'Authentic Full-Length Adhan Player'}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'rgba(250,246,236,0.82)' }}>
                {isUr
                  ? 'مسجد الحرام (مکہ)، مسجد نبوی (مدینہ) اور پاکستان کے معروف مؤذنین کی مکمل اذانیں'
                  : 'Verified full-length calls to prayer from Masjid al-Haram, Masjid an-Nabawi, and Pakistan.'}
              </p>
            </div>
            <div className="pill" style={{ background: 'rgba(255,255,255,0.1)', color: '#f3d782', borderColor: 'rgba(212,175,55,0.35)' }}>
              {isUr ? 'منتخب ڈیفالٹ:' : 'Default:'} {defaultAdhan.muezzin}
            </div>
          </div>

          {/* ACTIVE PLAYER DECK */}
          <div
            id="adhan-active-player"
            style={{
              background: 'rgba(3, 22, 17, 0.72)',
              border: '1px solid rgba(226, 194, 115, 0.35)',
              borderRadius: 16,
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div className="font-quran-ui" dir="rtl" style={{ fontSize: '1.05rem', color: '#f3d782' }}>
                  {activeTrack.muezzinAr}
                </div>
                <div id="adhan-active-muezzin" style={{ fontWeight: 700, fontSize: '1rem', color: '#fff' }}>
                  {activeTrack.muezzin}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'rgba(250,246,236,0.78)' }}>
                  {isUr ? activeTrack.mosqueUr : activeTrack.mosque} • {activeTrack.prayerType}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  id="btn-adhan-favorite-active"
                  className="btn btn-sm"
                  style={{
                    background: activeIsFavorite ? 'rgba(212,175,55,0.22)' : 'rgba(255,255,255,0.1)',
                    color: activeIsFavorite ? '#f3d782' : '#fff',
                    borderColor: 'rgba(212,175,55,0.35)',
                  }}
                  onClick={() => toggleFavoriteAdhan(activeTrack.id)}
                >
                  <Heart size={14} fill={activeIsFavorite ? 'currentColor' : 'none'} />
                  <span>{activeIsFavorite ? (isUr ? 'پسندیدہ' : 'Favorited') : isUr ? 'پسند کریں' : 'Favorite'}</span>
                </button>
                <button
                  id="btn-adhan-set-default"
                  className="btn btn-sm btn-gold"
                  onClick={() => {
                    updatePreferences({ adhanId: activeTrack.id });
                    showToast(`Default Adhan set to ${activeTrack.muezzin}.`);
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>
                    {preferences.adhanId === activeTrack.id
                      ? isUr
                        ? 'موجودہ ڈیفالٹ'
                        : 'Current Default'
                      : isUr
                      ? 'ڈیفالٹ منتخب کریں'
                      : 'Set as Default'}
                  </span>
                </button>
              </div>
            </div>

            {/* Seek / Progress Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.74rem', fontVariantNumeric: 'tabular-nums', minWidth: 40, color: '#f3d782' }}>
                {formatTime(currentTime)}
              </span>
              <input
                id="adhan-seek-slider"
                type="range"
                min={0}
                max={Math.max(1, Math.round(duration))}
                value={Math.min(Math.round(currentTime), Math.round(duration))}
                onChange={(e) => seekAdhan(Number(e.target.value))}
                aria-label="Adhan seek progress"
                style={{ flex: 1 }}
              />
              <span style={{ fontSize: '0.74rem', fontVariantNumeric: 'tabular-nums', minWidth: 40, textAlign: 'right', color: 'rgba(255,255,255,0.82)' }}>
                {formatTime(duration)}
              </span>
            </div>

            {/* Controls Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  id="btn-adhan-play-pause"
                  className="btn btn-sm btn-gold"
                  onClick={() => playTrack(activeTrack)}
                >
                  {isBuffering ? (
                    <Loader2 size={15} className="spin" />
                  ) : isPlaying ? (
                    <Pause size={15} />
                  ) : (
                    <Play size={15} />
                  )}
                  <span>
                    {isBuffering
                      ? isUr
                        ? 'لوڈ ہو رہا ہے...'
                        : 'Buffering...'
                      : isPlaying
                      ? isUr
                        ? 'وقفہ'
                        : 'Pause'
                      : currentTime > 0
                      ? isUr
                        ? 'جاری رکھیں'
                        : 'Resume'
                      : isUr
                      ? 'مکمل اذان سنیں'
                      : 'Play Full Adhan'}
                  </span>
                </button>
                <button
                  id="btn-adhan-stop"
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
                  onClick={stopAdhanPlayer}
                >
                  <Square size={13} />
                  <span>{isUr ? 'بند کریں' : 'Stop'}</span>
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  className="icon-btn"
                  style={{ width: 32, height: 32, background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'transparent' }}
                  onClick={() =>
                    updatePreferences({
                      prayerReminders: {
                        ...preferences.prayerReminders,
                        muted: !preferences.prayerReminders.muted,
                      },
                    })
                  }
                  aria-label="Mute or unmute Adhan"
                >
                  {preferences.prayerReminders.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={preferences.prayerReminders.muted ? 0 : preferences.prayerReminders.adhanVolume}
                  onChange={(e) =>
                    updatePreferences({
                      prayerReminders: {
                        ...preferences.prayerReminders,
                        muted: false,
                        adhanVolume: Number(e.target.value),
                      },
                    })
                  }
                  aria-label="Adhan Volume"
                  style={{ width: 88 }}
                />
              </div>
            </div>

            {audioError && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#fca5a5' }}>
                <AlertCircle size={14} />
                <span>{audioError}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* THREE SEPARATE CATEGORIES + FAVORITES TABS */}
      <div className="segmented" role="tablist" aria-label="Adhan Library Categories" style={{ overflowX: 'auto' }}>
        <button
          id="tab-adhan-makkah"
          className={`segmented-btn ${category === 'makkah' ? 'active' : ''}`}
          onClick={() => setCategory('makkah')}
        >
          {isUr ? 'مکہ — مسجد الحرام (۴)' : 'Makkah — Masjid al-Haram (4)'}
        </button>
        <button
          id="tab-adhan-madinah"
          className={`segmented-btn ${category === 'madinah' ? 'active' : ''}`}
          onClick={() => setCategory('madinah')}
        >
          {isUr ? 'مدینہ — مسجد نبوی (۴)' : 'Madinah — Masjid an-Nabawi (4)'}
        </button>
        <button
          id="tab-adhan-pakistan"
          className={`segmented-btn ${category === 'pakistan' ? 'active' : ''}`}
          onClick={() => setCategory('pakistan')}
        >
          {isUr ? 'پاکستان (۳)' : 'Pakistan (3)'}
        </button>
        <button
          id="tab-adhan-favorites"
          className={`segmented-btn ${category === 'favorites' ? 'active' : ''}`}
          onClick={() => setCategory('favorites')}
        >
          {isUr
            ? `پسندیدہ (${(preferences.favoriteAdhanIds || []).length})`
            : `Favorites (${(preferences.favoriteAdhanIds || []).length})`}
        </button>
      </div>

      {/* CATEGORY DESCRIPTION */}
      {category !== 'favorites' && (
        <div className="card" style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
              {isUr ? ADHAN_CATEGORY_META[category].titleUr : ADHAN_CATEGORY_META[category].titleEn}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {isUr ? ADHAN_CATEGORY_META[category].subtitleUr : ADHAN_CATEGORY_META[category].subtitleEn}
            </div>
          </div>
          <span className="font-quran-ui" dir="rtl" style={{ fontSize: '1.1rem', color: 'var(--gold-600)' }}>
            {ADHAN_CATEGORY_META[category].titleAr}
          </span>
        </div>
      )}

      {/* RECORDING CARDS */}
      <div className="grid-2">
        {displayedTracks.map((track) => {
          const isThisActive = activeTrack.id === track.id;
          const isThisPlaying = isThisActive && isPlaying;
          const isFav = (preferences.favoriteAdhanIds || []).includes(track.id);
          const isDefault = preferences.adhanId === track.id;
          const isCached = Boolean(cachedIds[track.id] || track.localUrl);

          return (
            <div
              key={track.id}
              id={`adhan-card-${track.id}`}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                borderColor: isThisActive ? 'var(--gold-500)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span className="pill gold" style={{ fontSize: '0.68rem' }}>
                      {track.prayerType}
                    </span>
                    <span className="pill" style={{ fontSize: '0.68rem' }}>
                      {track.durationLabel}
                    </span>
                    {isDefault && (
                      <span className="pill" style={{ fontSize: '0.68rem', background: 'rgba(11,107,86,0.16)', color: 'var(--emerald-700)' }}>
                        {isUr ? 'ڈیفالٹ' : 'Default'}
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                    {isUr ? track.muezzinUr : track.muezzin}
                  </div>
                  <div className="font-quran-ui" dir="rtl" style={{ fontSize: '0.95rem', color: 'var(--gold-600)' }}>
                    {track.muezzinAr}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {isUr ? track.mosqueUr : track.mosque}
                  </div>
                </div>

                <button
                  className="icon-btn"
                  onClick={() => toggleFavoriteAdhan(track.id)}
                  aria-label="Toggle favorite Adhan"
                  style={{ color: isFav ? 'var(--gold-600)' : undefined }}
                >
                  <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
                </button>
              </div>

              <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {track.details}
              </p>

              <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                <strong>{isUr ? 'ذریعہ و لائسنس:' : 'Source & License:'}</strong> {track.licenseLabel} • {track.source}
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 6 }}>
                <button
                  id={`btn-play-adhan-${track.id}`}
                  className="btn btn-sm btn-primary"
                  onClick={() => playTrack(track)}
                >
                  {isThisPlaying ? <Pause size={14} /> : <Play size={14} />}
                  <span>
                    {isThisPlaying
                      ? isUr
                        ? 'وقفہ'
                        : 'Pause'
                      : isUr
                      ? 'سنیں'
                      : 'Play Full'}
                  </span>
                </button>

                <button
                  className={`btn btn-sm ${isDefault ? 'btn-gold' : ''}`}
                  onClick={() => {
                    updatePreferences({ adhanId: track.id });
                    showToast(`Default Adhan set to ${track.muezzin}.`);
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>{isDefault ? (isUr ? 'منتخب' : 'Selected') : isUr ? 'ڈیفالٹ' : 'Set Default'}</span>
                </button>

                {track.downloadPermitted ? (
                  track.localUrl ? (
                    <span className="pill" style={{ fontSize: '0.7rem' }}>
                      {isUr ? 'آف لائن دستیاب' : 'Offline Ready'}
                    </span>
                  ) : isCached ? (
                    <button
                      className="btn btn-sm"
                      onClick={() => handleRemoveCached(track)}
                      title="Remove offline cached file"
                    >
                      <Trash2 size={13} />
                      <span>{isUr ? 'آف لائن محفوظ' : 'Offline Saved'}</span>
                    </button>
                  ) : (
                    <button
                      className="btn btn-sm"
                      disabled={downloadingId === track.id}
                      onClick={() => handleDownloadOffline(track)}
                    >
                      {downloadingId === track.id ? <Loader2 size={13} /> : <Download size={13} />}
                      <span>{isUr ? 'آف لائن محفوظ' : 'Save Offline'}</span>
                    </button>
                  )
                ) : (
                  <span className="pill" style={{ fontSize: '0.7rem' }}>
                    {isUr ? 'صرف آن لائن اسٹریمنگ' : 'Online Stream Only'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* HONEST AVAILABILITY NOTICE FOR PAKISTAN CATEGORY */}
      {category === 'pakistan' && (
        <div className="card" style={{ padding: '12px 14px', fontSize: '0.79rem', color: 'var(--text-secondary)' }}>
          <strong>{isUr ? 'پاکستانی مساجد کی ریکارڈنگز کے بارے میں شفاف نوٹ:' : 'Licensing & Authenticity Transparency (Pakistan):'}</strong>{' '}
          {isUr
            ? 'الحاج عبدالرؤف روفی کی مکمل اذان پبلک ڈومین (Public Domain Mark 1.0) کے تحت آف لائن شامل ہے۔ حافظ فہد شاہ (اذانِ فجر) اور حافظ احمد ہاشمی کی اذانیں انٹرنیٹ آرکائیو سے براہِ راست آن لائن چلائی جاتی ہیں۔ فیصل مسجد اسلام آباد یا بادشاہی مسجد لاہور کی باضابطہ اوپن لائسنس ریکارڈنگ دستیاب نہ ہونے کی وجہ سے کوئی جعلی ریکارڈنگ شامل نہیں کی گئی۔'
            : 'Al-Haaj Abdul Rauf Rufi is bundled offline under Public Domain Mark 1.0. Hafiz Fahad Shah (Fajr Adhan) and Hafiz Ahmad Hashmi are streamed directly from Internet Archive with offline download disabled to respect archive licensing. Official open-licensed Faisal Mosque / Badshahi Mosque Adhan masters are currently unavailable for redistribution and are intentionally not fabricated.'}
        </div>
      )}

      {/* PER-PRAYER ADHAN AUTOMATION & ANDROID PERMISSIONS */}
      <section id="per-prayer-adhan-config" className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Bell size={18} color="var(--gold-600)" />
              <span>
                {isUr ? 'ہر نماز کے لیے الگ اذان اور نوٹیفکیشن کنفیگریشن' : 'Per-Prayer Adhan Automation & Notifications'}
              </span>
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.79rem', color: 'var(--text-muted)' }}>
              {isUr
                ? 'ہر نماز کو الگ فعال/بند کریں اور اپنی پسند کی اذان منتخب کریں'
                : 'Enable or disable each daily prayer independently and assign a different Adhan voice per prayer.'}
            </p>
          </div>

          <div className="segmented">
            <button
              id="btn-adhan-mode-notif"
              className={`segmented-btn ${!preferences.prayerReminders.playAdhanAudio ? 'active' : ''}`}
              onClick={() => {
                const next = { ...preferences.prayerReminders, playAdhanAudio: false };
                updatePreferences({ prayerReminders: next });
                handleSyncSchedule(next);
              }}
            >
              {isUr ? 'صرف نوٹیفکیشن' : 'Notification Only'}
            </button>
            <button
              id="btn-adhan-mode-audio"
              className={`segmented-btn ${preferences.prayerReminders.playAdhanAudio ? 'active' : ''}`}
              onClick={() => {
                const next = { ...preferences.prayerReminders, playAdhanAudio: true };
                updatePreferences({ prayerReminders: next });
                handleSyncSchedule(next);
              }}
            >
              {isUr ? 'مکمل اذان آڈیو' : 'Adhan Audio Alert'}
            </button>
          </div>
        </div>

        {/* 5 Daily Prayer Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {PRAYER_LIST.map((p) => {
            const enabled = preferences.prayerReminders[p.key];
            const selectedId =
              preferences.prayerReminders.perPrayerAdhan?.[p.key] || preferences.adhanId;
            return (
              <div
                key={p.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-soft)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', minWidth: 110 }}>
                  <input
                    id={`toggle-prayer-${p.key}`}
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => {
                      const next = { ...preferences.prayerReminders, [p.key]: e.target.checked };
                      updatePreferences({ prayerReminders: next });
                      handleSyncSchedule(next);
                    }}
                  />
                  <strong style={{ fontSize: '0.88rem' }}>{isUr ? p.ur : p.en}</strong>
                </label>

                <select
                  id={`select-prayer-adhan-${p.key}`}
                  className="select"
                  style={{ flex: 1, minWidth: 200, maxWidth: 360, fontSize: '0.82rem' }}
                  value={selectedId}
                  disabled={!enabled}
                  onChange={(e) => {
                    const next = {
                      ...preferences.prayerReminders,
                      perPrayerAdhan: {
                        ...preferences.prayerReminders.perPrayerAdhan,
                        [p.key]: e.target.value,
                      },
                    };
                    updatePreferences({ prayerReminders: next });
                    handleSyncSchedule(next);
                  }}
                >
                  <optgroup label="Makkah — Masjid al-Haram">
                    {getAdhansByCategory('makkah').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.muezzin} ({t.prayerType})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Madinah — Masjid an-Nabawi">
                    {getAdhansByCategory('madinah').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.muezzin}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Pakistan">
                    {getAdhansByCategory('pakistan').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.muezzin} ({t.prayerType})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            );
          })}
        </div>

        {/* Permission Request & Honest Android OS Restrictions Notice */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            padding: '10px 12px',
            borderRadius: 12,
            background: 'rgba(212,175,55,0.09)',
            border: '1px solid rgba(212,175,55,0.28)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flex: 1, minWidth: 220, fontSize: '0.78rem' }}>
            <ShieldAlert size={16} color="var(--gold-600)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>
                {isUr ? 'نوٹیفکیشن کی اجازت:' : 'Notification Permission:'} {permState.toUpperCase()}
              </strong>
              <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                {scheduleNote ||
                  (isNativeAndroid()
                    ? 'Android background Adhan scheduling requires POST_NOTIFICATIONS permission, unrestricted battery settings, and Do Not Disturb allowance. Noor-e-Tilawat never claims guaranteed background playback if Android restricts alarms.'
                    : 'In web browsers, Adhan alerts cannot reliably fire when the browser tab is closed. Install the Noor-e-Tilawat Android APK for native scheduled notifications.')}
              </div>
            </div>
          </div>

          <button
            id="btn-request-adhan-permission"
            className="btn btn-sm btn-primary"
            onClick={handleRequestPermissionAndSync}
          >
            <Bell size={14} />
            <span>
              {permState === 'granted'
                ? isUr
                  ? 'اوقات ری سنک کریں'
                  : 'Re-Sync Prayer Alerts'
                : isUr
                ? 'اجازت دیں اور فعال کریں'
                : 'Allow & Schedule Alerts'}
            </span>
          </button>
        </div>
      </section>

      <BrandFooter />
    </div>
  );
}
