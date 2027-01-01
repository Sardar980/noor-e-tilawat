import React, { useState } from 'react';
import {
  CloudDownload,
  CloudUpload,
  Download,
  LogOut,
  Mail,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import { TAFSIR_EDITIONS, TRANSLATION_EDITIONS } from '../services/quranData';
import {
  sendPasswordReset,
  signInWithEmail,
  signUpWithEmail,
} from '../services/supabaseClient';
import type { TafsirEdition, TranslationEdition } from '../types';

export function AccountSyncView() {
  const { user, authLoading, cloudConfigured, syncStatus, syncNow, handleSignOut, isOnline, showToast, preferences } = useApp();
  const isUr = preferences.language === 'ur';

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signUpWithEmail(email, password, displayName);
        if (res.session) {
          setFormMsg({ type: 'success', text: 'Account created and signed in! Your reading progress is syncing to the cloud.' });
        } else {
          setFormMsg({
            type: 'success',
            text: 'Account created! Please check your email inbox to confirm your address before signing in.',
          });
        }
      } else if (mode === 'login') {
        await signInWithEmail(email, password);
        setFormMsg({ type: 'success', text: 'Signed in successfully! Restoring your cloud bookmarks and progress.' });
      } else {
        await sendPasswordReset(email);
        setFormMsg({ type: 'success', text: 'Password reset link sent to your email address.' });
      }
    } catch (err) {
      setFormMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Authentication request failed. Please verify your details and connection.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return <div className="card">Checking account session...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Local-First Guest Guarantee */}
      <div className="card-gold" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="section-title">
            {isUr ? 'اختیاری اکاؤنٹ اور کلاؤڈ سنکرونائزیشن' : 'Optional Account & Cross-Device Cloud Sync'}
          </h2>
          <p className="section-subtitle">
            Quran reading, audio recitations, Manzil, bookmarks, Tasbeeh, and prayer times work 100% in Guest Mode without registration. Sign in with Email &amp; Password only if you want cloud backup across devices.
          </p>
        </div>
        <span className={`status-pill ${user ? 'online' : 'gold'}`}>
          {user ? 'Signed In' : 'Guest Mode Active'}
        </span>
      </div>

      {!cloudConfigured ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Cloud backend environment variables are not configured in this build. Guest mode and local JSON backup/restore remain fully functional.
          </p>
        </div>
      ) : user ? (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="tool-icon-wrap">
                <UserIcon size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                  {user.user_metadata?.full_name || user.email}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{user.email}</div>
              </div>
            </div>
            <button className="btn btn-sm" onClick={handleSignOut}>
              <LogOut size={14} /> Sign Out (Keep Local Data)
            </button>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--bg-surface-alt)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.84rem' }}>
              <strong>Sync Status:</strong>{' '}
              {!isOnline
                ? 'Offline (changes saved locally and will sync when back online)'
                : syncStatus.state === 'syncing'
                ? 'Syncing with encrypted Supabase cloud...'
                : syncStatus.state === 'synced'
                ? `Synced ${syncStatus.lastSyncedAt ? new Date(syncStatus.lastSyncedAt).toLocaleTimeString() : ''}`
                : syncStatus.state === 'error'
                ? `Sync error: ${syncStatus.errorMessage}`
                : 'Ready'}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="btn btn-sm btn-primary"
                disabled={!isOnline || syncStatus.state === 'syncing'}
                onClick={() => syncNow('push').then(() => showToast('Synced local progress to cloud.'))}
              >
                <CloudUpload size={14} /> Sync to Cloud
              </button>
              <button
                className="btn btn-sm"
                disabled={!isOnline || syncStatus.state === 'syncing'}
                onClick={() => syncNow('pull')}
              >
                <CloudDownload size={14} /> Restore From Cloud
              </button>
              {syncStatus.state === 'error' && (
                <button className="btn btn-sm btn-gold" onClick={() => syncNow('push')}>
                  <RefreshCw size={14} /> Retry
                </button>
              )}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Synced data (protected by PostgreSQL Row Level Security): Bookmarks, Last-Read Quran Position, Reading History, Daily Goals, Favorite Reciters, Tasbeeh Counters, Ramadan Tracker, and Preferences.
          </p>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 520, width: '100%' }}>
          <div className="segmented" style={{ marginBottom: 16 }}>
            <button id="tab-auth-login" className={`segmented-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => { setMode('login'); setFormMsg(null); }}>
              Sign In
            </button>
            <button id="tab-auth-signup" className={`segmented-btn ${mode === 'signup' ? 'active' : ''}`} onClick={() => { setMode('signup'); setFormMsg(null); }}>
              Create Account
            </button>
            <button id="tab-auth-reset" className={`segmented-btn ${mode === 'reset' ? 'active' : ''}`} onClick={() => { setMode('reset'); setFormMsg(null); }}>
              Reset Password
            </button>
          </div>

          {formMsg && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                marginBottom: 14,
                fontSize: '0.84rem',
                background: formMsg.type === 'error' ? 'rgba(220,38,38,0.12)' : 'rgba(16,185,129,0.14)',
                border: `1px solid ${formMsg.type === 'error' ? 'rgba(220,38,38,0.35)' : 'rgba(16,185,129,0.35)'}`,
              }}
            >
              {formMsg.text}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'signup' && (
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Full Name</label>
                <input
                  id="input-auth-name"
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  required
                />
              </div>
            )}
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Email Address</label>
              <input
                id="input-auth-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </div>
            {mode !== 'reset' && (
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Password</label>
                <input
                  id="input-auth-password"
                  type="password"
                  minLength={6}
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                />
              </div>
            )}
            <button id="btn-auth-submit" type="submit" className="btn btn-primary" disabled={submitting || !isOnline}>
              <Mail size={16} />
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In & Sync'
                  : mode === 'signup'
                  ? 'Create Free Account'
                  : 'Send Password Reset Email'}
              </span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function PrivacyAndSourcesView() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 className="section-title">
          <Shield size={17} style={{ display: 'inline', verticalAlign: '-2px' }} /> Privacy Policy — Noor-e-Tilawat
        </h2>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          Noor-e-Tilawat is designed with a local-first, privacy-respecting architecture:
        </p>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li><strong>No mandatory account:</strong> You can read the complete Quran, Manzil, listen to verified recitations, calculate prayer times, use the Qibla compass, and track Tasbeeh completely anonymously in Guest Mode.</li>
          <li><strong>Location privacy:</strong> GPS coordinates (only when explicitly granted by you) are used to compute astronomical prayer times, Qibla direction, local timezone, and optional Open-Meteo weather. Manual city selection works without any location permission.</li>
          <li><strong>Optional Cloud Sync:</strong> If you choose to create an Email/Password account, only your Quran bookmarks, reading progress, preferences, Tasbeeh counts, and Ramadan tracker are synced to Supabase PostgreSQL protected by strict Row Level Security.</li>
          <li><strong>No intrusive tracking or ad networks:</strong> Noor-e-Tilawat contains zero third-party ad trackers and never sells user data.</li>
        </ul>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 className="section-title">Verified Quran, Translation, Tafseer, Weather &amp; Audio Sources</h2>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li><strong>15-Line Madinah Mushaf Layout &amp; Script (604 Pages):</strong> Verified King Fahd Glorious Quran Printing Complex (KFGQPC) 15-line Madinah Mushaf page, line boundaries, and official <code>text_qpc_hafs</code> Uthmani script via Quran.com API v4, cross-verified across 604 pages, 114 Surahs, 30 Paras, 7 Manzils, and 6,236 Ayahs.</li>
          <li><strong>Holy Quran Uthmani Script &amp; 7 Manzil Divisions:</strong> Verified 114 Surahs / 6,236 Ayahs / 7 Manzils from Tanzil.net / AlQuran.cloud (<code>quran-uthmani</code>).</li>
          <li><strong>Urdu &amp; English Translations:</strong> Maulana Fateh Muhammad Jalandhry (<code>ur.jalandhry</code>), Maulana Muhammad Junagarhi (<code>ur.junagarhi</code>), Imam Ahmed Raza Khan Kanz ul Iman (<code>ur.kanzuliman</code>), and Sahih International (<code>en.sahih</code>) via AlQuran.cloud.</li>
          <li><strong>Tafseer Sources:</strong> Urdu Tafsir Ibn Kathir (<code>ur-tafseer-ibn-e-kaseer</code>), Urdu Tafsir Bayan ul Quran by Dr. Israr Ahmad (<code>ur-tafsir-bayan-ul-quran</code>), and English Tafsir Ibn Kathir via Quran.com / open-source <code>spa5k/tafsir_api</code> jsDelivr CDN.</li>
          <li><strong>Quran Audio Reciters (25 Qaris + 2 Urdu Audio):</strong> Verified Makkah, Madinah, Pakistani (Qari Syed Sadaqat Ali, Qari Shakir Qasmi, Sudais &amp; Shuraim Urdu) &amp; International streams via EveryAyah.com, QuranicAudio.com, and MP3Quran.net. Reference YouTube links open directly on YouTube without ripping or redistribution.</li>
          <li><strong>Adhan Audio Library (Makkah, Madinah &amp; Pakistan):</strong> Authentic Public Domain Mark 1.0 recordings from Internet Archive (<code>azaan-of-world-mosques-english</code> — Sheikh Ali Ahmad Mulla, Sheikh Farooq Hadrawi, Sheikh Naif Saleh Feeda, Masjid al-Haram Fajr, Sheikh Essam Bukhari, Sheikh Abdur Rahman Khashoggi, Sheikh Faisal Noman, Sheikh Abdul Majeed Al-Sarihi, Al-Haaj Abdul Rauf Rufi; 4 full recordings bundled offline) plus verified Pakistani Internet Archive streams (Hafiz Fahad Shah Fajr, Hafiz Ahmad Hashmi — stream-only where offline redistribution license is unverified).</li>
          <li><strong>Live Weather &amp; Timezone:</strong> Open-Meteo open-source forecast API (<code>api.open-meteo.com</code>) + OpenStreetMap Nominatim reverse geocoding when GPS is granted.</li>
          <li><strong>Fonts:</strong> Official King Fahd Glorious Quran Printing Complex (KFGQPC) Uthmanic Script Hafs v18 (<code>UthmanicHafs1Ver18.woff2</code>), plus Noto Nastaliq Urdu, Amiri Quran, and Scheherazade New under the SIL Open Font License (OFL 1.1).</li>
          <li><strong>Astronomical Calculations:</strong> <code>adhan</code> open-source astronomical prayer &amp; Qibla library.</li>
        </ul>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const {
    preferences,
    updatePreferences,
    readingGoal,
    updateDailyTarget,
    exportBackup,
    importBackup,
    openTool,
    showToast,
  } = useApp();
  const isUr = preferences.language === 'ur';

  const handleDownloadBackup = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noor-e-tilawat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Local data backup downloaded.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importBackup(String(reader.result || ''));
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Invalid backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '1.35rem' }}>{isUr ? 'ترتیبات اور اکاؤنٹ' : 'Settings, Backup & Account'}</h1>
        <p className="section-subtitle">
          {isUr ? 'زبان، تھیم، تلاوت کا انداز، ڈیٹا بیک اپ اور پرائیویسی' : 'Customize language, theme, typography, reading goals, cloud sync & local backups'}
        </p>
      </div>

      {/* Interface & Theme */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>App Interface Language</label>
          <div className="segmented" style={{ marginTop: 6, width: '100%' }}>
            <button
              className={`segmented-btn ${preferences.language === 'en' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => updatePreferences({ language: 'en' })}
            >
              English
            </button>
            <button
              className={`segmented-btn ${preferences.language === 'ur' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => updatePreferences({ language: 'ur' })}
            >
              اردو (Urdu)
            </button>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>Reading Theme</label>
          <div className="segmented" style={{ marginTop: 6, width: '100%' }}>
            <button
              className={`segmented-btn ${preferences.theme === 'day' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => updatePreferences({ theme: 'day' })}
            >
              <Sun size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Day Cream
            </button>
            <button
              className={`segmented-btn ${preferences.theme === 'night' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => updatePreferences({ theme: 'night' })}
            >
              <Moon size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Night Emerald
            </button>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            Arabic Quran Font Size ({preferences.arabicFontSize}px)
          </label>
          <input
            type="range"
            min={22}
            max={44}
            value={preferences.arabicFontSize}
            onChange={(e) => updatePreferences({ arabicFontSize: Number(e.target.value) })}
            style={{ width: '100%', marginTop: 10, accentColor: '#0d5849' }}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            Weather Unit (°C / °F)
          </label>
          <div className="segmented" style={{ marginTop: 6, width: '100%' }}>
            <button
              className={`segmented-btn ${preferences.temperatureUnit === 'C' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => updatePreferences({ temperatureUnit: 'C' })}
            >
              Celsius (°C)
            </button>
            <button
              className={`segmented-btn ${preferences.temperatureUnit === 'F' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => updatePreferences({ temperatureUnit: 'F' })}
            >
              Fahrenheit (°F)
            </button>
          </div>
        </div>
      </div>

      {/* Quran & Goal Defaults */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>Default Translation</label>
          <select
            className="select"
            style={{ marginTop: 5 }}
            value={preferences.translationEdition}
            onChange={(e) => updatePreferences({ translationEdition: e.target.value as TranslationEdition })}
          >
            {TRANSLATION_EDITIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>Default Tafseer</label>
          <select
            className="select"
            style={{ marginTop: 5 }}
            value={preferences.tafsirEdition}
            onChange={(e) => updatePreferences({ tafsirEdition: e.target.value as TafsirEdition })}
          >
            {TAFSIR_EDITIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>Daily Reading Goal (Ayahs/day)</label>
          <input
            type="number"
            min={5}
            max={300}
            className="input"
            style={{ marginTop: 5 }}
            value={readingGoal.dailyAyahTarget}
            onChange={(e) => updateDailyTarget(Number(e.target.value) || 20)}
          />
        </div>
      </div>

      {/* Cloud Sync Embedded Section */}
      <AccountSyncView />

      {/* Local Data Backup & Restore + Privacy */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 className="section-title">Local Backup, Restore &amp; Privacy</h3>
          <p className="section-subtitle">Export all bookmarks, progress, Tasbeeh, and preferences to a JSON file anytime.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-primary" onClick={handleDownloadBackup}>
            <Download size={14} /> Export Backup JSON
          </button>
          <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> Restore Backup
            <input type="file" accept="application/json" style={{ display: 'none' }} onChange={handleRestoreFile} />
          </label>
          <button className="btn btn-sm" onClick={() => openTool('privacy')}>
            <Shield size={14} /> Privacy &amp; Sources
          </button>
        </div>
      </div>

      <BrandFooter />
    </div>
  );
}
