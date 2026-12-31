import React from 'react';
import {
  BookOpen,
  ChevronDown,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio, type RepeatMode } from '../context/AudioContext';
import { getReciterById, VERIFIED_RECITERS } from '../data/reciters';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function FullScreenAudioPlayer({ open, onClose }: Props) {
  const { meta, preferences, openQuran } = useApp();
  const {
    isPlaying,
    isLoading,
    error,
    reciterId,
    surah,
    ayah,
    playbackMode,
    currentTime,
    duration,
    playbackRate,
    repeatMode,
    isPlayingUrduTrack,
    activeSourceLabel,
    togglePlayPause,
    stopAudio,
    seekTo,
    nextTrack,
    prevTrack,
    setPlaybackRate,
    setRepeatMode,
    changeReciter,
    retryPlayback,
    playSurah,
    playAyah,
  } = useAudio();

  if (!open) return null;

  const isUr = preferences.language === 'ur';
  const reciter = getReciterById(reciterId);
  const surahMeta = meta?.surahs[surah - 1];

  return (
    <div
      id="fullscreen-audio-player"
      className="fullscreen-player-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Full Screen Quran Audio Player"
    >
      <div className="fullscreen-player-card">
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <button
            id="btn-close-fullscreen-player"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#faf5e8', borderColor: 'rgba(226,194,115,0.3)' }}
            onClick={onClose}
            aria-label="Minimize full screen audio player"
          >
            <ChevronDown size={20} />
          </button>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--gold-400)', fontWeight: 700 }}>
              {isUr ? 'قرآن آڈیو پلیئر' : 'Now Reciting • Quran Audio'}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'rgba(250,246,236,0.72)' }}>
              {activeSourceLabel || reciter.sourceAttribution}
            </div>
          </div>

          <button
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.09)', color: '#faf5e8', borderColor: 'rgba(226,194,115,0.32)' }}
            onClick={() => {
              onClose();
              openQuran({
                surah,
                page: surahMeta?.startPage || 1,
                mode: 'mushaf',
              });
            }}
            title="Open current Surah in 15-Line Mushaf"
          >
            <BookOpen size={14} /> Mushaf
          </button>
        </div>

        {/* Illuminated Quran Artwork Arch */}
        <div className="fullscreen-player-artwork">
          <div className="fullscreen-artwork-ring">
            <img src="/assets/icon-512.png" alt="Noor-e-Tilawat Emblem" />
          </div>
          {surahMeta && (
            <div className="font-quran" style={{ fontSize: '2.2rem', color: 'var(--gold-400)', marginTop: 10 }}>
              {surahMeta.name}
            </div>
          )}
          <h2 style={{ margin: '4px 0 2px', fontSize: '1.35rem', color: '#ffffff' }}>
            {surahMeta ? `${surahMeta.number}. ${surahMeta.englishName}` : `Surah ${surah}`}
            {playbackMode === 'ayah' ? ` — Ayah ${ayah}` : ''}
            {isPlayingUrduTrack ? ' (Urdu Audio)' : ''}
          </h2>
          <div style={{ fontSize: '0.9rem', color: 'rgba(250,246,236,0.85)', fontWeight: 600 }}>
            {reciter.name}
          </div>
          <div className="font-urdu" style={{ fontSize: '0.92rem', color: 'var(--gold-400)', lineHeight: 1.7 }}>
            {reciter.nameUr} • {reciter.affiliationEn}
          </div>
        </div>

        {/* Error & Retry */}
        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(217, 119, 6, 0.24)',
              border: '1px solid rgba(251, 191, 36, 0.5)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.83rem', color: '#fef3c7' }}>{error}</span>
            <button className="btn btn-sm btn-gold" onClick={retryPlayback}>
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        )}

        {/* Seek Bar */}
        <div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={Math.min(currentTime, duration || 100)}
            onChange={(e) => seekTo(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#e2c273', cursor: 'pointer' }}
            aria-label="Full screen seek bar"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'rgba(250,246,236,0.78)', fontVariantNumeric: 'tabular-nums' }}>
            <span>{formatTime(currentTime)}</span>
            <span>{isLoading ? 'Buffering...' : formatTime(duration)}</span>
          </div>
        </div>

        {/* Main Transport Controls */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
          <button
            className="icon-btn"
            style={{ width: 44, height: 44, background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(226,194,115,0.28)' }}
            onClick={prevTrack}
            aria-label="Previous Surah or Ayah"
          >
            <SkipBack size={20} />
          </button>

          <button
            id="btn-fullscreen-play-pause"
            className="btn btn-gold"
            style={{ width: 66, height: 66, borderRadius: '50%', padding: 0 }}
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isLoading ? <Loader2 size={26} className="spin" /> : isPlaying ? <Pause size={26} /> : <Play size={26} />}
          </button>

          <button
            className="icon-btn"
            style={{ width: 44, height: 44, background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(226,194,115,0.28)' }}
            onClick={nextTrack}
            aria-label="Next Surah or Ayah"
          >
            <SkipForward size={20} />
          </button>

          <button
            className="icon-btn"
            style={{ width: 40, height: 40, background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.8)', borderColor: 'transparent' }}
            onClick={() => {
              stopAudio();
              onClose();
            }}
            aria-label="Stop playback"
          >
            <Square size={16} />
          </button>
        </div>

        {/* Reciter Switcher, Speed, Repeat & Mode */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <select
            className="select"
            style={{ background: 'rgba(4,28,22,0.85)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.34)', fontSize: '0.82rem' }}
            value={reciterId}
            onChange={(e) => changeReciter(e.target.value)}
            aria-label="Switch reciter in full screen player"
          >
            {VERIFIED_RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.region})
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ background: 'rgba(4,28,22,0.85)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.34)', fontSize: '0.82rem' }}
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            aria-label="Playback speed"
          >
            {[0.75, 1, 1.25, 1.5].map((r) => (
              <option key={r} value={r}>
                Speed: {r}x
              </option>
            ))}
          </select>

          <button
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.34)' }}
            onClick={() => (playbackMode === 'surah' ? playAyah(surah, ayah) : playSurah(surah))}
          >
            <Volume2 size={14} /> {playbackMode === 'surah' ? 'Switch to Ayah Mode' : 'Switch to Full Surah'}
          </button>
        </div>

        {/* Repeat Chips */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Repeat size={14} color="#e2c273" />
          {(['off', 'ayah', 'surah', 'range'] as RepeatMode[]).map((rm) => (
            <button
              key={rm}
              className={`btn btn-sm ${repeatMode === rm ? 'btn-gold' : ''}`}
              style={
                repeatMode === rm
                  ? undefined
                  : { background: 'rgba(255,255,255,0.08)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.28)' }
              }
              onClick={() => setRepeatMode(rm)}
            >
              {rm === 'off' ? 'Repeat Off' : rm === 'ayah' ? 'Repeat Ayah' : rm === 'surah' ? 'Repeat Surah' : 'Repeat Range'}
            </button>
          ))}
        </div>

        <div style={{ textAlign: 'center', fontSize: '0.72rem', color: 'rgba(250,246,236,0.62)' }}>
          MediaSession controls active where supported by OS/browser • Separate from Adhan audio channel
        </div>
      </div>
    </div>
  );
}
