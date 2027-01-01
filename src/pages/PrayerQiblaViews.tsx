import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Compass,
  Info,
  LocateFixed,
  MapPin,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { CITY_PRESETS } from '../data/islamicContent';
import { VERIFIED_ADHANS } from '../data/reciters';
import {
  checkNotificationPermissionStatus,
  isNativeAndroid,
  requestAdhanNotificationPermission,
  syncNativePrayerNotifications,
  type NotificationPermissionState,
} from '../services/adhanNotificationService';
import {
  CALCULATION_METHODS,
  calculateMonthlySchedule,
  calculatePrayerSchedule,
  formatCountdown,
  formatPrayerTime,
  getHijriDate,
  getMonthHijriGrid,
  getQiblaInfo,
  IMPORTANT_ISLAMIC_EVENTS,
} from '../services/prayerService';
import { formatLocalDateTime } from '../services/weatherAndLocation';
import type { AsrMethodId, CalculationMethodId, CommunityPreferenceId } from '../types';

const COMMUNITY_OPTIONS: Array<{ id: CommunityPreferenceId; labelEn: string; labelUr: string }> = [
  { id: 'none', labelEn: 'Not specified (Optional)', labelUr: 'منتخب نہیں (اختیاری)' },
  { id: 'sunni', labelEn: 'Sunni', labelUr: 'سنی' },
  { id: 'deobandi', labelEn: 'Deobandi', labelUr: 'دیوبندی' },
  { id: 'sunni-barelvi', labelEn: 'Sunni Barelvi', labelUr: 'سنی بریلوی' },
];

export function PrayerTimesView() {
  const { preferences, updatePreferences, detectMyLocation, locating, showToast } = useApp();
  const { stopAudio: stopQuranAudio } = useAudio();
  const isUr = preferences.language === 'ur';
  const [now, setNow] = useState(() => new Date());
  const [tab, setTab] = useState<'daily' | 'monthly' | 'adhan' | 'settings'>('daily');
  const [notifPerm, setNotifPerm] = useState<NotificationPermissionState>('prompt');
  const [notifNote, setNotifNote] = useState<string>('');

  // Adhan preview player (user-initiated only, kept completely separate from Quran audio!)
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAdhanId, setPlayingAdhanId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    checkNotificationPermissionStatus().then(setNotifPerm);
    return () => {
      window.clearInterval(id);
      if (adhanAudioRef.current) {
        adhanAudioRef.current.pause();
      }
    };
  }, []);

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

  const monthly = useMemo(
    () =>
      calculateMonthlySchedule(
        preferences.location,
        now.getFullYear(),
        now.getMonth(),
        preferences.calculationMethod,
        preferences.asrMethod
      ),
    [preferences.location, now.getFullYear(), now.getMonth(), preferences.calculationMethod, preferences.asrMethod]
  );

  // Sync Android native notifications whenever reminders or location schedule update
  useEffect(() => {
    syncNativePrayerNotifications(schedule, preferences.prayerReminders, preferences.location.city).then((res) => {
      setNotifNote(res.note);
    });
  }, [schedule, preferences.prayerReminders, preferences.location.city]);

  const toggleAdhanPreview = (id: string, url: string) => {
    if (preferences.prayerReminders.muted) {
      showToast('Adhan audio is currently muted. Unmute first to preview.');
      return;
    }
    // Keep Quran audio completely separate from Adhan preview
    stopQuranAudio();
    if (!adhanAudioRef.current) {
      adhanAudioRef.current = new Audio();
      adhanAudioRef.current.addEventListener('ended', () => setPlayingAdhanId(null));
    }
    const el = adhanAudioRef.current;
    if (playingAdhanId === id && !el.paused) {
      el.pause();
      setPlayingAdhanId(null);
      return;
    }
    el.pause();
    el.src = url;
    el.volume = preferences.prayerReminders.adhanVolume;
    el.play()
      .then(() => setPlayingAdhanId(id))
      .catch(() => showToast('Could not play Adhan preview.'));
  };

  const handleEnableNotifications = async () => {
    const perm = await requestAdhanNotificationPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      const res = await syncNativePrayerNotifications(schedule, preferences.prayerReminders, preferences.location.city);
      setNotifNote(res.note);
      showToast(
        isNativeAndroid()
          ? `Scheduled ${res.scheduledCount} Android prayer notifications.`
          : 'Browser notification permission granted.'
      );
    } else if (perm === 'denied') {
      showToast('Notification permission denied. Enable it in device/browser settings to receive alerts.');
    } else {
      showToast('Notifications are unavailable in this browser environment.');
    }
  };

  const prayerRows = [
    { key: 'fajr' as const, en: 'Fajr', ur: 'فجر', time: schedule.fajr, remindable: true },
    { key: 'sunrise' as const, en: 'Sunrise', ur: 'طلوعِ آفتاب', time: schedule.sunrise, remindable: false },
    { key: 'dhuhr' as const, en: 'Dhuhr', ur: 'ظہر', time: schedule.dhuhr, remindable: true },
    { key: 'asr' as const, en: 'Asr', ur: 'عصر', time: schedule.asr, remindable: true },
    { key: 'maghrib' as const, en: 'Maghrib', ur: 'مغرب', time: schedule.maghrib, remindable: true },
    { key: 'isha' as const, en: 'Isha', ur: 'عشاء', time: schedule.isha, remindable: true },
  ];

  const selectedAdhan = VERIFIED_ADHANS.find((a) => a.id === preferences.adhanId) || VERIFIED_ADHANS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Countdown & Local Time Header */}
      <div className="emerald-hero">
        <div className="emerald-hero-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--gold-400)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em' }}>
              <MapPin size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {preferences.location.city}, {preferences.location.country} • {localClock.tzLabel}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'rgba(250,246,236,0.85)', marginTop: 4 }}>
              {localClock.dayStr}, {localClock.dateStr} • Local Time: <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{localClock.timeStr}</strong>
            </div>
            <h2 style={{ margin: '8px 0 4px', fontSize: '1.48rem' }}>
              {isUr ? `اگلی نماز: ${schedule.nextPrayer}` : `Next Prayer: ${schedule.nextPrayer}`} • {formatPrayerTime(schedule.nextPrayerTime, cityTimeZone)}
            </h2>
            <div style={{ fontSize: '1.02rem', color: 'var(--gold-400)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {isUr ? 'باقی وقت: ' : 'Countdown: '} {formatCountdown(schedule.nextPrayerTime, now)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button id="btn-prayer-gps" className="btn btn-sm btn-gold" onClick={detectMyLocation} disabled={locating}>
              <LocateFixed size={14} /> {locating ? 'Detecting...' : isUr ? 'جی پی ایس لوکیشن' : 'Auto-Detect GPS'}
            </button>
            <button id="btn-prayer-notify" className="btn btn-sm" onClick={handleEnableNotifications}>
              <Bell size={14} /> {notifPerm === 'granted' ? 'Notifications Allowed' : isUr ? 'اذان یاددہانی فعال کریں' : 'Allow Notifications'}
            </button>
          </div>
        </div>
      </div>

      {/* Location Quick Selector */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
        <div>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {isUr ? 'شہر منتخب کریں (عالمی)' : 'Select City (Pakistan, UAE, KSA, Turkey & Worldwide)'}
          </label>
          <select
            id="select-prayer-city"
            className="select"
            style={{ marginTop: 4 }}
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
                showToast(`Prayer times & local timezone updated to ${preset.city} (${preset.timeZone}).`);
              }
            }}
          >
            {!CITY_PRESETS.some((c) => c.city === preferences.location.city) && (
              <option value="__custom__">
                {preferences.location.city}, {preferences.location.country} (GPS)
              </option>
            )}
            {CITY_PRESETS.map((c) => (
              <option key={`${c.city}-${c.country}`} value={c.city}>
                {c.city}, {c.country} ({c.timeZone})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {isUr ? 'حساب کا طریقہ' : 'Calculation Method'}
          </label>
          <select
            id="select-calc-method"
            className="select"
            style={{ marginTop: 4 }}
            value={preferences.calculationMethod}
            onChange={(e) => updatePreferences({ calculationMethod: e.target.value as CalculationMethodId })}
          >
            {CALCULATION_METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {isUr ? m.labelUr : m.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {isUr ? 'فقہِ عصر' : 'Asr Calculation'}
          </label>
          <select
            id="select-asr-method"
            className="select"
            style={{ marginTop: 4 }}
            value={preferences.asrMethod}
            onChange={(e) => updatePreferences({ asrMethod: e.target.value as AsrMethodId })}
          >
            <option value="Hanafi">Hanafi Asr (2× Shadow — Later Time)</option>
            <option value="Shafi">Shafi’i / Standard Asr (1× Shadow — Earlier Time)</option>
          </select>
        </div>
      </div>

      {/* Section Switcher */}
      <div className="segmented">
        <button id="tab-prayer-daily" className={`segmented-btn ${tab === 'daily' ? 'active' : ''}`} onClick={() => setTab('daily')}>
          {isUr ? 'پانچ نمازیں' : '5 Daily Prayers'}
        </button>
        <button id="tab-prayer-adhan" className={`segmented-btn ${tab === 'adhan' ? 'active' : ''}`} onClick={() => setTab('adhan')}>
          {isUr ? 'اذان آڈیو اور الرٹس' : 'Adhan Audio & Alerts'}
        </button>
        <button id="tab-prayer-settings" className={`segmented-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
          {isUr ? 'فقہ اور کمیونٹی ترتیبات' : 'Calculation & Community'}
        </button>
        <button id="tab-prayer-monthly" className={`segmented-btn ${tab === 'monthly' ? 'active' : ''}`} onClick={() => setTab('monthly')}>
          {isUr ? 'ماہانہ شیڈول' : 'Monthly Table'}
        </button>
      </div>

      {/* DAILY TIMETABLE */}
      {tab === 'daily' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {prayerRows.map((row) => {
            const isNext = schedule.nextPrayer.toLowerCase() === row.key;
            const enabled = row.remindable
              ? preferences.prayerReminders[row.key as 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha']
              : false;
            return (
              <div
                key={row.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: isNext ? 'rgba(202, 160, 67, 0.15)' : 'var(--bg-surface-alt)',
                  border: isNext ? '1px solid var(--border-gold)' : '1px solid transparent',
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.98rem' }}>{isUr ? row.ur : row.en}</strong>
                  {isNext && (
                    <span className="status-pill gold" style={{ marginInlineStart: 8, padding: '2px 8px', fontSize: '0.7rem' }}>
                      Next
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem', fontVariantNumeric: 'tabular-nums' }}>
                    {formatPrayerTime(row.time, cityTimeZone)}
                  </span>
                  {row.remindable && (
                    <button
                      id={`btn-toggle-reminder-${row.key}`}
                      className={`btn btn-sm ${enabled ? 'btn-primary' : ''}`}
                      onClick={() =>
                        updatePreferences({
                          prayerReminders: {
                            ...preferences.prayerReminders,
                            [row.key]: !enabled,
                          },
                        })
                      }
                      aria-label={`Toggle ${row.en} Adhan notification`}
                    >
                      <Bell size={13} /> {enabled ? 'Adhan On' : 'Off'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)', paddingTop: 6 }}>
            <span>
              Sehri / Imsak (10m before Fajr): <strong>{formatPrayerTime(schedule.sehriEnd, cityTimeZone)}</strong>
            </span>
            <span>
              Iftar (Maghrib): <strong>{formatPrayerTime(schedule.iftar, cityTimeZone)}</strong>
            </span>
            <span>
              Active Adhan: <strong>{selectedAdhan.name}</strong>
            </span>
          </div>
        </div>
      )}

      {/* ADHAN AUDIO & NOTIFICATIONS */}
      {tab === 'adhan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <input
                  id="chk-adhan-audio"
                  type="checkbox"
                  checked={preferences.prayerReminders.playAdhanAudio}
                  onChange={(e) =>
                    updatePreferences({
                      prayerReminders: { ...preferences.prayerReminders, playAdhanAudio: e.target.checked },
                    })
                  }
                />
                <span>
                  {isUr
                    ? 'نماز کے وقت اذان آڈیو نوٹیفکیشن'
                    : 'Play Adhan sound on scheduled prayer alerts (opt-in to avoid unexpected loud audio)'}
                </span>
              </label>

              <button
                className="btn btn-sm"
                onClick={() => {
                  if (adhanAudioRef.current) adhanAudioRef.current.pause();
                  setPlayingAdhanId(null);
                  updatePreferences({
                    prayerReminders: { ...preferences.prayerReminders, muted: !preferences.prayerReminders.muted },
                  });
                }}
              >
                {preferences.prayerReminders.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{preferences.prayerReminders.muted ? 'Muted' : 'Sound Active'}</span>
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Adhan Preview Volume:</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={preferences.prayerReminders.adhanVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updatePreferences({ prayerReminders: { ...preferences.prayerReminders, adhanVolume: v } });
                  if (adhanAudioRef.current) adhanAudioRef.current.volume = v;
                }}
                style={{ flex: 1, maxWidth: 260, accentColor: '#0d5849' }}
              />
              <span style={{ fontSize: '0.82rem' }}>{Math.round(preferences.prayerReminders.adhanVolume * 100)}%</span>
            </div>

            {/* Per-prayer toggle strip */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6 }}>
              {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => {
                const on = preferences.prayerReminders[k];
                return (
                  <button
                    key={k}
                    className={`btn btn-sm ${on ? 'btn-primary' : ''}`}
                    onClick={() =>
                      updatePreferences({
                        prayerReminders: { ...preferences.prayerReminders, [k]: !on },
                      })
                    }
                  >
                    <Bell size={13} /> {k.charAt(0).toUpperCase() + k.slice(1)}: {on ? 'On' : 'Off'}
                  </button>
                );
              })}
            </div>

            {/* Honest Android & Web Background Permission Status */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 11,
                background: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
              }}
            >
              <Info size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--gold-600)' }} />
              <div>
                <strong>Notification Status ({notifPerm.toUpperCase()}):</strong>{' '}
                {notifNote ||
                  'Prayer notifications use your selected city’s local time. Background Adhan delivery on Android requires notification permission and depends on system Do Not Disturb and battery optimization settings.'}
              </div>
            </div>
          </div>

          <div className="grid-2">
            {VERIFIED_ADHANS.map((a) => {
              const selected = preferences.adhanId === a.id;
              const isPlayingThis = playingAdhanId === a.id;
              return (
                <div key={a.id} className={selected ? 'card-gold' : 'card'} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{a.name}</div>
                    <div className="font-urdu" style={{ fontSize: '0.9rem', color: 'var(--emerald-700)', lineHeight: 1.7 }}>
                      {a.nameUr}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {a.durationLabel} • {a.licenseLabel}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      id={`btn-preview-adhan-${a.id}`}
                      className="btn btn-sm"
                      onClick={() => toggleAdhanPreview(a.id, a.localUrl || a.remoteUrl)}
                    >
                      {isPlayingThis ? <Pause size={14} /> : <Play size={14} />}
                      <span>{isPlayingThis ? 'Stop Preview' : 'Preview Sound'}</span>
                    </button>
                    <button
                      className={`btn btn-sm ${selected ? 'btn-gold' : 'btn-primary'}`}
                      onClick={() => {
                        updatePreferences({ adhanId: a.id });
                        showToast(`Selected ${a.name} as default Adhan.`);
                      }}
                    >
                      {selected ? 'Selected' : 'Set Default'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EXPLAINED CALCULATION METHODS & OPTIONAL COMMUNITY PREFERENCE */}
      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className="section-title">{isUr ? 'عصر کا حساب (حنفی اور شافعی)' : 'Asr Juristic Calculation Explained'}</h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Prayer times are computed astronomically using your location coordinates, solar depression angles (Calculation Method), and the classical Asr shadow ratio below:
            </p>
            <div className="grid-2">
              <button
                id="btn-asr-hanafi"
                type="button"
                className={preferences.asrMethod === 'Hanafi' ? 'card-gold' : 'card'}
                style={{ textAlign: 'left', cursor: 'pointer' }}
                onClick={() => updatePreferences({ asrMethod: 'Hanafi' })}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Hanafi Asr Calculation</strong>
                  {preferences.asrMethod === 'Hanafi' && <span className="status-pill gold">Active</span>}
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '0.81rem', color: 'var(--text-secondary)' }}>
                  Asr begins when an object’s shadow equals <strong>twice (2×)</strong> its height plus its noon shadow. Produces the later Asr time standard across Pakistan, India, Bangladesh, and Hanafi communities.
                </p>
              </button>

              <button
                id="btn-asr-shafi"
                type="button"
                className={preferences.asrMethod === 'Shafi' ? 'card-gold' : 'card'}
                style={{ textAlign: 'left', cursor: 'pointer' }}
                onClick={() => updatePreferences({ asrMethod: 'Shafi' })}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Shafi’i / Standard Asr Calculation</strong>
                  {preferences.asrMethod === 'Shafi' && <span className="status-pill gold">Active</span>}
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '0.81rem', color: 'var(--text-secondary)' }}>
                  Asr begins when an object’s shadow equals <strong>once (1×)</strong> its height plus its noon shadow. Produces the earlier Asr time followed by the Shafi’i, Maliki, and Hanbali schools.
                </p>
              </button>
            </div>
          </div>

          <div className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <h3 className="section-title">
                {isUr ? 'اختیاری کمیونٹی ترجیح (معلوماتی)' : 'Optional Community Preference (Informational)'}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                {isUr
                  ? 'یہ صرف آپ کی ذاتی پروفائل کے لیے ایک اختیاری معلوماتی انتخاب ہے۔ یہ اوقاتِ نماز کے فلکیاتی حساب یا عصر کے فارمولے کو تبدیل نہیں کرتا۔'
                  : 'This selector is an optional informational preference saved to your profile. It does NOT replace the Calculation Method or Asr Juristic Method above and does not alter astronomical prayer-time formulas.'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {COMMUNITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  id={`btn-community-${opt.id}`}
                  type="button"
                  className={`btn btn-sm ${preferences.communityPreference === opt.id ? 'btn-primary' : ''}`}
                  onClick={() => {
                    updatePreferences({ communityPreference: opt.id });
                    showToast(`Community preference saved: ${opt.labelEn}`);
                  }}
                >
                  {isUr ? opt.labelUr : opt.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MONTHLY TIMETABLE */}
      {tab === 'monthly' && (
        <div className="card">
          <h3 style={{ margin: '0 0 12px', fontSize: '1rem' }}>
            {now.toLocaleString(undefined, { month: 'long', year: 'numeric' })} — {preferences.location.city} ({cityTimeZone})
          </h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Fajr</th>
                  <th>Sunrise</th>
                  <th>Dhuhr</th>
                  <th>Asr</th>
                  <th>Maghrib</th>
                  <th>Isha</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map((day) => {
                  const isToday = day.date.getDate() === now.getDate();
                  return (
                    <tr key={day.date.getDate()} className={isToday ? 'today-row' : undefined}>
                      <td>{day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td>
                      <td>{formatPrayerTime(day.fajr, cityTimeZone)}</td>
                      <td>{formatPrayerTime(day.sunrise, cityTimeZone)}</td>
                      <td>{formatPrayerTime(day.dhuhr, cityTimeZone)}</td>
                      <td>{formatPrayerTime(day.asr, cityTimeZone)}</td>
                      <td>{formatPrayerTime(day.maghrib, cityTimeZone)}</td>
                      <td>{formatPrayerTime(day.isha, cityTimeZone)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function QiblaCompassView() {
  const { preferences, updatePreferences, showToast } = useApp();
  const isUr = preferences.language === 'ur';

  const qibla = useMemo(
    () => getQiblaInfo(preferences.location.latitude, preferences.location.longitude),
    [preferences.location.latitude, preferences.location.longitude]
  );

  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<'checking' | 'active' | 'permission-required' | 'unavailable'>('checking');

  const attachOrientation = () => {
    let received = false;
    const handler = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      let deg: number | null = null;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        deg = webkitHeading;
      } else if (
        typeof ev.alpha === 'number' &&
        !Number.isNaN(ev.alpha) &&
        !(ev.alpha === 0 && (ev.beta === 0 || ev.beta === null) && (ev.gamma === 0 || ev.gamma === null))
      ) {
        deg = (360 - ev.alpha) % 360;
      }
      if (deg !== null) {
        received = true;
        setHeading(Math.round(deg));
        setSensorStatus('active');
      }
    };
    window.addEventListener('deviceorientationabsolute', handler as EventListener, true);
    window.addEventListener('deviceorientation', handler, true);

    const timer = window.setTimeout(() => {
      if (!received) {
        setSensorStatus('unavailable');
      }
    }, 1200);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('deviceorientationabsolute', handler as EventListener, true);
      window.removeEventListener('deviceorientation', handler, true);
    };
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorStatus('unavailable');
      return;
    }
    const reqPerm = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (typeof reqPerm === 'function') {
      setSensorStatus('permission-required');
      return;
    }
    return attachOrientation();
  }, []);

  const requestCompassPermission = async () => {
    const reqPerm = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (typeof reqPerm === 'function') {
      try {
        const res = await reqPerm();
        if (res === 'granted') {
          attachOrientation();
        } else {
          setSensorStatus('unavailable');
        }
      } catch {
        setSensorStatus('unavailable');
      }
    }
  };

  const relativeAngle = heading !== null ? (qibla.bearing - heading + 360) % 360 : qibla.bearing;
  const alignedWithKaaba = heading !== null && (relativeAngle < 7 || relativeAngle > 353);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card-gold" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, padding: 24 }}>
        <div>
          <h2 style={{ margin: 0 }}>{isUr ? 'قبلہ نما کمپاس' : 'Qibla Direction Compass'}</h2>
          <p className="section-subtitle">
            {preferences.location.city}, {preferences.location.country} • {qibla.bearing}° from True North • {qibla.distanceKm.toLocaleString()} km to Holy Kaaba
          </p>
        </div>

        <div className="compass-dial" style={alignedWithKaaba ? { borderColor: '#10b981', boxShadow: '0 0 28px rgba(16,185,129,0.28)' } : undefined}>
          <span style={{ position: 'absolute', top: 10, fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-muted)' }}>N</span>
          <span style={{ position: 'absolute', bottom: 10, fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-muted)' }}>S</span>
          <span style={{ position: 'absolute', right: 12, fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-muted)' }}>E</span>
          <span style={{ position: 'absolute', left: 12, fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-muted)' }}>W</span>

          <div
            style={{
              position: 'absolute',
              inset: 16,
              transform: `rotate(${relativeAngle}deg)`,
              transition: 'transform 0.2s ease-out',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: '#052922',
                border: '2px solid #e2c273',
                color: '#e2c273',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.85rem',
                fontWeight: 800,
              }}
              title="Kaaba Direction"
            >
              🕋
            </div>
            <div style={{ width: 4, height: 78, background: 'linear-gradient(180deg, #caa043 0%, #0d5849 100%)', borderRadius: 4 }} />
          </div>

          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'var(--bg-surface-solid)',
              border: '2px solid var(--border-gold)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
            }}
          >
            <strong style={{ fontSize: '0.95rem' }}>{qibla.bearing}°</strong>
            <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>QIBLA</span>
          </div>
        </div>

        {sensorStatus === 'active' && heading !== null ? (
          <div className="status-pill online" style={{ margin: '0 auto' }}>
            <Compass size={14} /> Live Magnetometer Active • Device Heading: {heading}° {alignedWithKaaba ? '• Facing Qibla!' : ''}
          </div>
        ) : sensorStatus === 'permission-required' ? (
          <button className="btn btn-primary" style={{ margin: '0 auto' }} onClick={requestCompassPermission}>
            <Compass size={16} /> Grant Compass Sensor Access
          </button>
        ) : (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'rgba(217, 119, 6, 0.12)',
              border: '1px solid rgba(217, 119, 6, 0.35)',
              fontSize: '0.83rem',
              textAlign: 'left',
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            <AlertTriangle size={18} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Device Compass Sensor Unavailable:</strong> This browser or desktop device is not reporting live magnetometer orientation. The dial above displays the exact astronomical bearing (<strong>{qibla.bearing}° clockwise from True North</strong>) for {preferences.location.city}. On an Android phone with a magnetometer, live compass rotation activates automatically.
            </div>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="section-title" style={{ marginBottom: 8 }}>
            {isUr ? 'کمپاس کیلیبریشن ہدایات' : 'Compass Calibration Instructions'}
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <li>Move your phone gently in a figure-8 motion three times away from metal objects or magnetic cases.</li>
            <li>Hold the device flat and level while aligning the Kaaba marker with the top of the dial.</li>
            <li>Verify your city or enable GPS below for accurate bearing calculation.</li>
          </ul>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="section-title">{isUr ? 'لوکیشن منتخب کریں' : 'Location Fallback'}</h3>
          <select
            className="select"
            value={preferences.location.city}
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
                });
                showToast(`Qibla bearing recalculated for ${preset.city}.`);
              }
            }}
          >
            {CITY_PRESETS.map((c) => (
              <option key={`${c.city}-${c.country}`} value={c.city}>
                {c.city}, {c.country}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export function HijriCalendarView() {
  const { preferences, updatePreferences } = useApp();
  const isUr = preferences.language === 'ur';
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const cityTimeZone =
    preferences.location.timeZone ||
    CITY_PRESETS.find((c) => c.city === preferences.location.city)?.timeZone ||
    'UTC';

  const todayHijri = useMemo(() => getHijriDate(today, preferences.hijriOffset), [preferences.hijriOffset]);
  const grid = useMemo(
    () => getMonthHijriGrid(viewYear, viewMonth, preferences.hijriOffset),
    [viewYear, viewMonth, preferences.hijriOffset]
  );

  const todaySchedule = useMemo(
    () => calculatePrayerSchedule(preferences.location, today, preferences.calculationMethod, preferences.asrMethod),
    [preferences.location, preferences.calculationMethod, preferences.asrMethod]
  );

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="emerald-hero">
        <div className="emerald-hero-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <span className="status-pill gold" style={{ background: 'rgba(202,160,67,0.2)', color: 'var(--gold-400)' }}>
              <Calendar size={13} /> {isUr ? 'ہجری اور عیسوی کیلنڈر' : 'Islamic Hijri & Gregorian Calendar'}
            </span>
            <h2 style={{ margin: '10px 0 4px', fontSize: '1.5rem' }}>{todayHijri.formattedEn}</h2>
            <div className="font-urdu" style={{ color: 'var(--gold-400)', fontSize: '1.1rem' }}>
              {todayHijri.formattedAr}
            </div>
            <div style={{ fontSize: '0.84rem', opacity: 0.85, marginTop: 4 }}>
              {today.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • Sehri: {formatPrayerTime(todaySchedule.sehriEnd, cityTimeZone)} • Iftar: {formatPrayerTime(todaySchedule.iftar, cityTimeZone)}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: '0.76rem', color: 'var(--gold-400)', fontWeight: 700 }}>
              {isUr ? 'چاند کی رویت کے مطابق تاریخ ایڈجسٹ کریں' : 'Moon-Sighting Hijri Adjustment'}
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              {[-2, -1, 0, 1, 2].map((off) => (
                <button
                  key={off}
                  className={`btn btn-sm ${preferences.hijriOffset === off ? 'btn-gold' : ''}`}
                  onClick={() => updatePreferences({ hijriOffset: off })}
                >
                  {off > 0 ? `+${off}d` : `${off}d`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-head">
          <button className="btn btn-sm" onClick={prevMonth}>← Prev</button>
          <h3 className="section-title">
            {new Date(viewYear, viewMonth, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' })}
          </h3>
          <button className="btn btn-sm" onClick={nextMonth}>Next →</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center' }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', padding: '4px 0' }}>
              {d}
            </div>
          ))}
          {Array.from({ length: grid.firstWeekday }).map((_, idx) => (
            <div key={`empty-${idx}`} />
          ))}
          {grid.cells.map((cell) => {
            const isToday =
              cell.gregorianDate.getDate() === today.getDate() &&
              cell.gregorianDate.getMonth() === today.getMonth() &&
              cell.gregorianDate.getFullYear() === today.getFullYear();
            const hasEvent = cell.events.length > 0;
            return (
              <div
                key={cell.gregorianDay}
                style={{
                  padding: '8px 4px',
                  borderRadius: 10,
                  background: isToday
                    ? 'var(--emerald-800)'
                    : hasEvent
                    ? 'rgba(202, 160, 67, 0.16)'
                    : 'var(--bg-surface-alt)',
                  color: isToday ? '#fffdf5' : 'var(--text-primary)',
                  border: hasEvent || isToday ? '1px solid var(--border-gold)' : '1px solid transparent',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{cell.gregorianDay}</div>
                <div style={{ fontSize: '0.66rem', opacity: 0.8 }}>
                  {cell.hijri.day} {cell.hijri.monthNameEn.slice(0, 3)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h3 className="section-title" style={{ marginBottom: 12 }}>
          {isUr ? 'اہم اسلامی ایام اور تہوار' : 'Important Islamic Dates (Ramadan, Eid, Ashura, Hajj)'}
        </h3>
        <div className="grid-2">
          {IMPORTANT_ISLAMIC_EVENTS.map((ev) => (
            <div key={`${ev.hijriMonth}-${ev.hijriDay}`} className="card" style={{ padding: 14, background: 'var(--bg-surface-alt)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: '0.9rem' }}>{isUr ? ev.titleUr : ev.titleEn}</strong>
                <span className="status-pill gold" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                  {ev.hijriDay}/{ev.hijriMonth} AH
                </span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {isUr ? ev.descriptionUr : ev.descriptionEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
