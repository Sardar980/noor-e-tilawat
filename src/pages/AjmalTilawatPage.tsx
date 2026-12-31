import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Headphones,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { BEAUTIFUL_SURAH_COLLECTION } from '../data/beautifulRecitations';
import {
  BUNDLED_ALAFASY_SURAHS,
  getReciterById,
  URDU_TRANSLATION_AUDIO_RECITERS,
  VERIFIED_RECITERS,
} from '../data/reciters';
import { downloadSurahForOffline } from '../services/offlineAudio';
import { loadQuranUthmani, loadTranslation, stripBismillahPrefix, toArabicIndicDigits } from '../services/quranData';
import type { AyahRecord } from '../types';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AjmalTilawatPage() {
  const { meta, preferences, updatePreferences, openQuran, openTool, showToast } = useApp();
  const {
    isPlaying,
    isLoading,
    error,
    surah: playingSurah,
    ayah: playingAyah,
    playbackMode,
    reciterId,
    currentTime,
    duration,
    playbackRate,
    isPlayingUrduTrack,
    playSurah,
    playAyah,
    togglePlayPause,
    seekTo,
    setPlaybackRate,
    setPlayUrduAfterAyah,
    retryPlayback,
  } = useAudio();

  const isUr = preferences.language === 'ur';
  const [selectedIdx, setSelectedIdx] = useState(0); // Default Surah Ar-Rahman
  const activeEntry = BEAUTIFUL_SURAH_COLLECTION[selectedIdx] || BEAUTIFUL_SURAH_COLLECTION[0];

  const [selectedReciterId, setSelectedReciterId] = useState<string>(
    activeEntry.recommendedReciterIds[0] || 'sadaqat_ali'
  );
  const [audioWithUrduMode, setAudioWithUrduMode] = useState<'arabic-only' | 'arabic-urdu'>('arabic-only');
  const [downloading, setDownloading] = useState(false);

  // Synced text preview (first 8 verses of the active Surah for reading along)
  const [previewAyahs, setPreviewAyahs] = useState<Array<{ ayah: AyahRecord; urdu: string }>>([]);

  useEffect(() => {
    setSelectedReciterId(activeEntry.recommendedReciterIds[0] || 'sadaqat_ali');
  }, [activeEntry.surahNumber, activeEntry.recommendedReciterIds]);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadQuranUthmani(), loadTranslation(preferences.translationEdition)])
      .then(([u, tr]) => {
        if (!mounted) return;
        const sKey = String(activeEntry.surahNumber);
        const ayahs = (u[sKey] || []).slice(0, 8);
        const translations = tr[sKey] || [];
        setPreviewAyahs(
          ayahs.map((a, i) => ({
            ayah: a,
            urdu: translations[i] || '',
          }))
        );
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activeEntry.surahNumber, preferences.translationEdition]);

  const activeReciter = getReciterById(selectedReciterId);
  const isThisSurahActive = playingSurah === activeEntry.surahNumber;
  const isThisPlaying = isThisSurahActive && isPlaying;
  const isBundled =
    selectedReciterId === 'alafasy' && BUNDLED_ALAFASY_SURAHS.includes(activeEntry.surahNumber);

  // Group reciters cleanly for the dropdown (Recommended first, then all others)
  const recommendedReciters = useMemo(
    () =>
      activeEntry.recommendedReciterIds
        .map((id) => VERIFIED_RECITERS.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r)),
    [activeEntry.recommendedReciterIds]
  );

  const otherReciters = useMemo(
    () => VERIFIED_RECITERS.filter((r) => !activeEntry.recommendedReciterIds.includes(r.id)),
    [activeEntry.recommendedReciterIds]
  );

  const handlePlayCurrent = () => {
    if (isThisPlaying) {
      togglePlayPause();
      return;
    }
    if (audioWithUrduMode === 'arabic-urdu') {
      if (selectedReciterId === 'sudais_shuraim_urdu') {
        setPlayUrduAfterAyah(false);
        playSurah(activeEntry.surahNumber, 'sudais_shuraim_urdu');
      } else if (activeReciter.everyAyahFolder) {
        setPlayUrduAfterAyah(true);
        playAyah(activeEntry.surahNumber, 1, selectedReciterId);
      } else {
        // Surah-only Arabic reciter + Urdu mode -> play verified Sudais & Shuraim Urdu Full Surah
        setPlayUrduAfterAyah(false);
        playSurah(activeEntry.surahNumber, 'sudais_shuraim_urdu');
        showToast('Playing verified Arabic + Urdu full Surah recording (Sudais & Shuraim + Urdu).');
      }
    } else {
      setPlayUrduAfterAyah(false);
      playSurah(activeEntry.surahNumber, selectedReciterId);
    }
  };

  const handleReplay = () => {
    if (isThisSurahActive) {
      seekTo(0);
      if (!isPlaying) togglePlayPause();
    } else {
      handlePlayCurrent();
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const targetRec =
        audioWithUrduMode === 'arabic-urdu' && !activeReciter.everyAyahFolder
          ? 'sudais_shuraim_urdu'
          : selectedReciterId;
      await downloadSurahForOffline(targetRec, activeEntry.surahNumber, activeEntry.titleEn, () => {});
      showToast(`Saved ${activeEntry.titleEn} (${getReciterById(targetRec).name}) for offline listening.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed. Check internet connection.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrevSurah = () => {
    const nextIdx = (selectedIdx - 1 + BEAUTIFUL_SURAH_COLLECTION.length) % BEAUTIFUL_SURAH_COLLECTION.length;
    setSelectedIdx(nextIdx);
  };

  const handleNextSurah = () => {
    const nextIdx = (selectedIdx + 1) % BEAUTIFUL_SURAH_COLLECTION.length;
    setSelectedIdx(nextIdx);
  };

  const activeSurahMeta = meta?.surahs[activeEntry.surahNumber - 1];

  return (
    <div id="ajmal-tilawat-page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* PREMIUM HERO HEADER: أَجْمَلُ التِّلَاوَات */}
      <section className="emerald-hero">
        <img src="/assets/hero-banner.webp" alt="" className="emerald-hero-bg" />
        <div className="emerald-hero-overlay" />
        <div className="emerald-hero-content" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <span className="status-pill gold" style={{ background: 'rgba(202,160,67,0.22)', color: 'var(--gold-400)' }}>
                <Sparkles size={13} /> {BEAUTIFUL_SURAH_COLLECTION.length} Heart-Touching Special Surahs
              </span>
              <h1 style={{ margin: '10px 0 4px', fontSize: 'clamp(1.38rem, 3vw, 1.95rem)', display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                <span className="font-arabic" style={{ color: 'var(--gold-400)' }}>أَجْمَلُ التِّلَاوَاتِ</span>
                <span className="font-display" style={{ letterSpacing: '0.05em' }}>AJMAL-UT-TILAWAT</span>
              </h1>
              <p style={{ margin: 0, fontSize: '0.89rem', color: 'rgba(250,246,236,0.88)' }}>
                {isUr
                  ? 'خوبصورت اور روح پرور سورتیں — قاری منتخب کریں، اردو ترجمہ کے ساتھ سنیں اور مصحف میں پڑھیں'
                  : 'The Most Beautiful Quran Recitations — Switch verified Qaris with dropdown, listen with or without Urdu translation'}
              </p>
            </div>
            <button className="btn btn-gold" onClick={() => openTool('rooh')}>
              <Headphones size={15} /> {isUr ? 'روحِ قرآن قراء' : 'All Reciter Categories'}
            </button>
          </div>

          {/* Curated Surah Selector Strip */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {BEAUTIFUL_SURAH_COLLECTION.map((item, idx) => (
              <button
                key={item.surahNumber}
                id={`btn-ajmal-surah-${item.surahNumber}`}
                className={`btn btn-sm ${selectedIdx === idx ? 'btn-gold' : ''}`}
                style={
                  selectedIdx === idx
                    ? undefined
                    : { background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.3)' }
                }
                onClick={() => setSelectedIdx(idx)}
              >
                <span>{isUr ? item.titleUr : item.titleEn.replace('Surah ', '')}</span>
                <span className="font-arabic" style={{ fontSize: '0.95rem', opacity: 0.9 }}>{item.titleAr.replace('سُورَةُ ', '')}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ACTIVE SPECIAL SURAH PLAYER & RECITER DROPDOWN STAGE */}
      <section className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
          <div>
            <span className="status-pill gold">
              Surah {activeEntry.surahNumber} • {activeEntry.ayahCount} Ayahs
              {activeSurahMeta ? ` • Page ${activeSurahMeta.startPage}` : ''}
            </span>
            <h2 style={{ margin: '8px 0 4px', fontSize: '1.38rem' }}>
              {isUr ? activeEntry.titleUr : activeEntry.titleEn}
            </h2>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {isUr ? activeEntry.themeUr : activeEntry.themeEn}
            </p>
          </div>
          <div className="font-quran" style={{ fontSize: '2.1rem', color: 'var(--emerald-700)', lineHeight: 1.4 }}>
            {activeEntry.titleAr}
          </div>
        </div>

        {/* RECITER DROPDOWN WITH BEAUTIFUL ARROW + AUDIO TRANSLATION MODE */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
              {isUr ? 'مستند قاری منتخب کریں (Dropdown)' : 'Select Verified Reciter (Arrow Dropdown)'}
            </label>
            <div style={{ position: 'relative' }}>
              <select
                id="select-ajmal-reciter"
                className="select"
                style={{ paddingRight: 38, appearance: 'none', fontWeight: 600 }}
                value={selectedReciterId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setSelectedReciterId(newId);
                  if (isThisPlaying) {
                    playSurah(activeEntry.surahNumber, newId);
                  }
                }}
              >
                <optgroup label="Recommended for this Surah">
                  {recommendedReciters.map((r) => (
                    <option key={r.id} value={r.id}>
                      ★ {r.name} ({r.region})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="All Verified Qaris">
                  {otherReciters.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.region})
                    </option>
                  ))}
                </optgroup>
              </select>
              <ChevronDown
                size={18}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none',
                  color: 'var(--gold-600)',
                }}
              />
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {activeReciter.affiliationEn} • {activeReciter.sourceAttribution}
              {isBundled ? ' • Bundled Offline' : ''}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
              {isUr ? 'تلاوت اور اردو ترجمہ موڈ' : 'Audio Recitation Mode'}
            </label>
            <div className="segmented" style={{ width: '100%', justifyContent: 'space-between' }}>
              <button
                id="btn-ajmal-mode-arabic"
                className={`segmented-btn ${audioWithUrduMode === 'arabic-only' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setAudioWithUrduMode('arabic-only');
                  setPlayUrduAfterAyah(false);
                }}
              >
                {isUr ? 'صرف عربی تلاوت' : 'Arabic Only'}
              </button>
              <button
                id="btn-ajmal-mode-urdu"
                className={`segmented-btn ${audioWithUrduMode === 'arabic-urdu' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setAudioWithUrduMode('arabic-urdu')}
              >
                {isUr ? 'عربی + اردو آڈیو' : 'Arabic + Urdu Audio'}
              </button>
            </div>
            {audioWithUrduMode === 'arabic-urdu' && (
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Urdu Voice:</span>
                <select
                  className="select"
                  style={{ width: 'auto', padding: '4px 8px', fontSize: '0.76rem' }}
                  value={preferences.audioTranslationReciterId || URDU_TRANSLATION_AUDIO_RECITERS[0].id}
                  onChange={(e) => updatePreferences({ audioTranslationReciterId: e.target.value })}
                >
                  {URDU_TRANSLATION_AUDIO_RECITERS.map((ur) => (
                    <option key={ur.id} value={ur.id}>
                      {ur.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* ERROR BANNER IF ANY */}
        {error && isThisSurahActive && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, background: 'rgba(217,119,6,0.12)', border: '1px solid rgba(217,119,6,0.4)' }}>
            <span style={{ fontSize: '0.82rem', color: '#b45309' }}>{error}</span>
            <button className="btn btn-sm btn-gold" onClick={retryPlayback}>
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        )}

        {/* SEEK PROGRESS BAR */}
        <div>
          <input
            type="range"
            min={0}
            max={isThisSurahActive ? duration || 100 : 100}
            value={isThisSurahActive ? Math.min(currentTime, duration || 100) : 0}
            onChange={(e) => {
              if (isThisSurahActive) seekTo(Number(e.target.value));
            }}
            style={{ width: '100%', accentColor: '#caa043', cursor: 'pointer' }}
            aria-label="Special Surah progress bar"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            <span>{isThisSurahActive ? formatTime(currentTime) : '0:00'}</span>
            <span>
              {isThisSurahActive
                ? isLoading
                  ? 'Buffering audio...'
                  : `${getReciterById(reciterId).name}${playbackMode === 'ayah' ? ` • Ayah ${playingAyah}` : ''}${isPlayingUrduTrack ? ' (Urdu Audio)' : ''}`
                : `${activeReciter.name} ready`}
            </span>
            <span>{isThisSurahActive ? formatTime(duration) : '--:--'}</span>
          </div>
        </div>

        {/* PLAYBACK CONTROLS BAR */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" onClick={handlePrevSurah} aria-label="Previous Special Surah">
              <ChevronLeft size={16} /> Prev
            </button>
            <button
              id="btn-ajmal-play"
              className="btn btn-primary"
              style={{ padding: '10px 22px', borderRadius: 999 }}
              onClick={handlePlayCurrent}
            >
              {isThisSurahActive && isLoading ? (
                <Loader2 size={16} className="spin" />
              ) : isThisPlaying ? (
                <Pause size={16} />
              ) : (
                <Play size={16} />
              )}
              <span>{isThisPlaying ? (isUr ? 'روکیں' : 'Pause Recitation') : isUr ? 'مکمل سورۃ چلائیں' : 'Play Full Surah'}</span>
            </button>
            <button className="btn btn-sm" onClick={handleReplay} title="Replay from start">
              <RotateCcw size={14} /> Replay
            </button>
            <button className="btn btn-sm" onClick={handleNextSurah} aria-label="Next Special Surah">
              Next <ChevronRight size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              aria-label="Playback speed"
            >
              {[0.75, 1, 1.25, 1.5].map((r) => (
                <option key={r} value={r}>
                  {r}x Speed
                </option>
              ))}
            </select>

            {!isBundled && activeReciter.surahBaseUrl && (
              <button className="btn btn-sm" disabled={downloading} onClick={handleDownload}>
                <Download size={14} /> {downloading ? 'Saving...' : isUr ? 'آف لائن' : 'Download'}
              </button>
            )}

            <button
              className="btn btn-sm btn-gold"
              onClick={() =>
                openQuran({
                  surah: activeEntry.surahNumber,
                  page: activeSurahMeta?.startPage || 1,
                  mode: 'mushaf',
                })
              }
            >
              <BookOpen size={14} /> {isUr ? '۱۵ سطری مصحف' : 'Open 15-Line Mushaf'}
            </button>
          </div>
        </div>
      </section>

      {/* EXTERNAL YOUTUBE REFERENCE LISTENING OPTIONS (NEVER RIPPED OR REDISTRIBUTED) */}
      {activeEntry.externalYoutubeRefs && activeEntry.externalYoutubeRefs.length > 0 && (
        <section id="ajmal-youtube-references" className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="section-title">
                {isUr ? 'بیرونی یوٹیوب تلاوت ریفرنس لنکس' : 'External YouTube Recitation References'}
              </h3>
              <p className="section-subtitle">
                {isUr
                  ? 'ان یوٹیوب تلاوتوں کو کاپی یا ڈاؤن لوڈ نہیں کیا گیا — آپ انہیں براہِ راست یوٹیوب پر سن سکتے ہیں۔'
                  : 'Supplied YouTube reference recitations open directly on YouTube (respecting licensing — no audio ripping or unauthorized redistribution).'}
              </p>
            </div>
            <span className="status-pill">External Links</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeEntry.externalYoutubeRefs.map((ref) => (
              <a
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{ justifyContent: 'space-between', textAlign: 'left', padding: '10px 14px' }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{ref.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {ref.reciterNote} • {ref.url}
                  </div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--emerald-700)', fontSize: '0.8rem', fontWeight: 700 }}>
                  Open on YouTube <ExternalLink size={14} />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* READ ALONG — ARABIC & URDU TRANSLATION PREVIEW */}
      <section className="mushaf-frame" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 className="section-title">
              {isUr ? `${activeEntry.titleUr} — تلاوت کے ساتھ پڑھیں` : `Read Along — ${activeEntry.titleEn} (Opening Verses)`}
            </h3>
            <p className="section-subtitle">
              {isUr ? 'مکمل سورۃ پڑھنے کے لیے بٹن دبائیں' : 'Authentic Uthmani Arabic + Urdu translation side-by-side'}
            </p>
          </div>
          <button
            className="btn btn-sm btn-primary"
            onClick={() =>
              openQuran({ surah: activeEntry.surahNumber, ayah: 1, mode: 'surah', openInReader: true })
            }
          >
            <Volume2 size={14} /> {isUr ? `مکمل ${activeEntry.ayahCount} آیات پڑھیں` : `Read All ${activeEntry.ayahCount} Ayahs`}
          </button>
        </div>

        <div className="mushaf-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {previewAyahs.map(({ ayah, urdu }) => (
            <div key={ayah.n} className="ayah-card" style={{ padding: '12px 14px' }}>
              <div className="font-quran" style={{ fontSize: '1.65rem', textAlign: 'right', marginBottom: 8 }}>
                {stripBismillahPrefix(activeEntry.surahNumber, ayah.n, ayah.t)}
                <span className="ayah-end-mark">﴿{toArabicIndicDigits(ayah.n)}﴾</span>
              </div>
              <div className="font-urdu" style={{ fontSize: '1.05rem', textAlign: 'right', color: 'var(--text-secondary)' }}>
                {urdu}
              </div>
            </div>
          ))}
        </div>
      </section>

      <BrandFooter />
    </div>
  );
}
