import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getAyahAudioUrl, getReciterById, getSurahAudioUrl, URDU_TRANSLATION_AUDIO_RECITERS } from '../data/reciters';
import { getOfflineSurahBlobUrl } from '../services/offlineAudio';
import { loadAudioResume, saveJson } from '../services/storage';
import type { AudioResumeState } from '../types';
import { useApp } from './AppContext';

export type RepeatMode = 'off' | 'ayah' | 'surah' | 'range';
export type PlaybackMode = 'ayah' | 'surah';

interface AudioContextValue {
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  reciterId: string;
  surah: number;
  ayah: number;
  playbackMode: PlaybackMode;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  rangeStart: number;
  rangeEnd: number;
  playUrduAfterAyah: boolean;
  isPlayingUrduTrack: boolean;
  activeSourceLabel: string;
  resumeState: AudioResumeState | null;
  hasActiveTrack: boolean;
  playAyah: (surah: number, ayah: number, overrideReciterId?: string) => Promise<void>;
  playSurah: (surah: number, overrideReciterId?: string) => Promise<void>;
  togglePlayPause: () => void;
  stopAudio: () => void;
  seekTo: (seconds: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setPlaybackRate: (rate: number) => void;
  setRepeatMode: (mode: RepeatMode) => void;
  setRangeBounds: (start: number, end: number) => void;
  setPlayUrduAfterAyah: (enabled: boolean) => void;
  changeReciter: (reciterId: string) => void;
  resumeLastAudio: () => void;
  retryPlayback: () => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const { meta, preferences, updatePreferences, showToast } = useApp();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const [resumeState, setResumeState] = useState<AudioResumeState | null>(() => loadAudioResume());
  const [hasActiveTrack, setHasActiveTrack] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [surah, setSurah] = useState<number>(() => resumeState?.surah || 1);
  const [ayah, setAyah] = useState<number>(() => resumeState?.ayah || 1);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>(() => resumeState?.playbackMode || 'surah');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(7);
  const [playUrduAfterAyah, setPlayUrduAfterAyah] = useState(false);
  const [isPlayingUrduTrack, setIsPlayingUrduTrack] = useState(false);
  const [activeSourceLabel, setActiveSourceLabel] = useState('');

  const reciterId = preferences.selectedReciterId;

  // Keep refs fresh for audio event callbacks
  const stateRef = useRef({
    surah,
    ayah,
    playbackMode,
    reciterId,
    repeatMode,
    rangeStart,
    rangeEnd,
    playUrduAfterAyah,
    isPlayingUrduTrack,
    meta,
    audioTranslationReciterId: preferences.audioTranslationReciterId,
  });
  stateRef.current = {
    surah,
    ayah,
    playbackMode,
    reciterId,
    repeatMode,
    rangeStart,
    rangeEnd,
    playUrduAfterAyah,
    isPlayingUrduTrack,
    meta,
    audioTranslationReciterId: preferences.audioTranslationReciterId,
  };

  const cleanupBlobUrl = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  };

  const updateMediaSession = useCallback(
    (s: number, a: number, mode: PlaybackMode, rId: string, playing: boolean) => {
      if (!('mediaSession' in navigator)) return;
      const surahInfo = meta?.surahs[s - 1];
      const rec = getReciterById(rId);
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title:
            mode === 'ayah'
              ? `${surahInfo?.englishName || `Surah ${s}`} — Ayah ${a}`
              : `${surahInfo?.englishName || `Surah ${s}`} (${surahInfo?.name || ''})`,
          artist: rec.name,
          album: 'نورِ تلاوت | NOOR-E-TILAWAT',
          artwork: [
            { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch {
        // Ignore unsupported media session implementations
      }
    },
    [meta]
  );

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const loadAndPlayUrl = useCallback(
    async (
      url: string,
      s: number,
      a: number,
      mode: PlaybackMode,
      rId: string,
      sourceLabel: string,
      isUrduTrack = false,
      startAtSeconds = 0
    ) => {
      const el = ensureAudio();
      setError(null);
      setIsLoading(true);
      setHasActiveTrack(true);
      setSurah(s);
      setAyah(a);
      setPlaybackMode(mode);
      setIsPlayingUrduTrack(isUrduTrack);
      setActiveSourceLabel(sourceLabel);

      el.pause();
      el.src = url;
      el.playbackRate = playbackRate;
      if (startAtSeconds > 0) {
        const onMeta = () => {
          try {
            el.currentTime = Math.min(startAtSeconds, el.duration || startAtSeconds);
          } catch {
            // ignore
          }
          el.removeEventListener('loadedmetadata', onMeta);
        };
        el.addEventListener('loadedmetadata', onMeta);
      }

      try {
        await el.play();
        setIsPlaying(true);
        setIsLoading(false);
        updateMediaSession(s, a, mode, rId, true);
        const saved: AudioResumeState = {
          reciterId: rId,
          surah: s,
          ayah: a,
          playbackMode: mode,
          currentTime: startAtSeconds,
          updatedAt: new Date().toISOString(),
        };
        setResumeState(saved);
        saveJson('audio_resume', saved);
      } catch (err) {
        setIsLoading(false);
        setIsPlaying(false);
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Tap Play to start audio playback.'
            : !navigator.onLine
            ? 'Offline: Download this Surah or switch to a bundled offline Daily Surah (Alafasy).'
            : 'Audio stream failed to load. Tap Retry or try another verified reciter.';
        setError(msg);
      }
    },
    [ensureAudio, playbackRate, updateMediaSession]
  );

  const playSurah = useCallback(
    async (targetSurah: number, overrideReciterId?: string) => {
      const rId = overrideReciterId || stateRef.current.reciterId;
      if (overrideReciterId && overrideReciterId !== stateRef.current.reciterId) {
        updatePreferences({ selectedReciterId: overrideReciterId });
      }
      const rec = getReciterById(rId);
      cleanupBlobUrl();

      // 1. Check user's IndexedDB downloaded audio first
      const offlineBlob = await getOfflineSurahBlobUrl(rec.id, targetSurah);
      if (offlineBlob) {
        blobUrlRef.current = offlineBlob;
        await loadAndPlayUrl(offlineBlob, targetSurah, 1, 'surah', rec.id, 'Offline Download');
        return;
      }

      // 2. Check bundled offline daily Surah or verified remote Surah MP3
      const surahUrl = getSurahAudioUrl(rec, targetSurah);
      if (surahUrl) {
        await loadAndPlayUrl(
          surahUrl.url,
          targetSurah,
          1,
          'surah',
          rec.id,
          surahUrl.isBundled ? 'Bundled Offline Audio' : rec.sourceAttribution
        );
        return;
      }

      // 3. Fallback to ayah-by-ayah if reciter only has ayah audio
      const ayahUrl = getAyahAudioUrl(rec, targetSurah, 1);
      if (ayahUrl) {
        await loadAndPlayUrl(ayahUrl, targetSurah, 1, 'ayah', rec.id, rec.sourceAttribution);
      } else {
        setError('No verified audio source available for this reciter.');
      }
    },
    [loadAndPlayUrl, updatePreferences]
  );

  const playAyah = useCallback(
    async (targetSurah: number, targetAyah: number, overrideReciterId?: string) => {
      const rId = overrideReciterId || stateRef.current.reciterId;
      if (overrideReciterId && overrideReciterId !== stateRef.current.reciterId) {
        updatePreferences({ selectedReciterId: overrideReciterId });
      }
      const rec = getReciterById(rId);
      cleanupBlobUrl();

      const ayahUrl = getAyahAudioUrl(rec, targetSurah, targetAyah);
      if (!ayahUrl) {
        // Reciter is Surah-only (e.g. Qari Syed Sadaqat Ali)
        showToast(`${rec.name} provides complete Surah recitations — playing Surah ${targetSurah}.`);
        await playSurah(targetSurah, rId);
        return;
      }

      await loadAndPlayUrl(ayahUrl, targetSurah, targetAyah, 'ayah', rec.id, rec.sourceAttribution, false);
    },
    [loadAndPlayUrl, playSurah, showToast, updatePreferences]
  );

  const nextTrack = useCallback(() => {
    const st = stateRef.current;
    const surahMeta = st.meta?.surahs[st.surah - 1];
    const maxAyah = surahMeta?.ayahCount || 7;
    if (st.playbackMode === 'ayah') {
      if (st.ayah < maxAyah) {
        playAyah(st.surah, st.ayah + 1);
      } else if (st.surah < 114) {
        playAyah(st.surah + 1, 1);
      }
    } else {
      if (st.surah < 114) {
        playSurah(st.surah + 1);
      }
    }
  }, [playAyah, playSurah]);

  const prevTrack = useCallback(() => {
    const st = stateRef.current;
    if (st.playbackMode === 'ayah') {
      if (st.ayah > 1) {
        playAyah(st.surah, st.ayah - 1);
      } else if (st.surah > 1) {
        const prevMeta = st.meta?.surahs[st.surah - 2];
        playAyah(st.surah - 1, prevMeta?.ayahCount || 1);
      }
    } else {
      if (st.surah > 1) {
        playSurah(st.surah - 1);
      }
    }
  }, [playAyah, playSurah]);

  // Attach HTMLAudioElement listeners once
  useEffect(() => {
    const el = ensureAudio();

    const onTimeUpdate = () => {
      setCurrentTime(el.currentTime || 0);
      setDuration(Number.isFinite(el.duration) ? el.duration : 0);
      // Periodically persist resume timestamp
      if (Math.floor(el.currentTime) % 5 === 0 && el.currentTime > 1) {
        const st = stateRef.current;
        const saved: AudioResumeState = {
          reciterId: st.reciterId,
          surah: st.surah,
          ayah: st.ayah,
          playbackMode: st.playbackMode,
          currentTime: Math.floor(el.currentTime),
          updatedAt: new Date().toISOString(),
        };
        saveJson('audio_resume', saved);
      }
    };

    const onPlaying = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };

    const onPause = () => {
      setIsPlaying(false);
    };

    const onWaiting = () => setIsLoading(true);
    const onCanPlay = () => setIsLoading(false);

    const onError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      setError(
        !navigator.onLine
          ? 'You are offline. Play bundled Daily Surahs (Alafasy) or downloaded audio.'
          : 'Could not stream audio track. Please retry or switch reciter.'
      );
    };

    const onEnded = () => {
      const st = stateRef.current;
      const surahMeta = st.meta?.surahs[st.surah - 1];
      const maxAyah = surahMeta?.ayahCount || 7;

      // Optional Urdu translation audio immediately following Arabic ayah
      if (st.playbackMode === 'ayah' && st.playUrduAfterAyah && !st.isPlayingUrduTrack) {
        const urduRec =
          URDU_TRANSLATION_AUDIO_RECITERS.find((r) => r.id === st.audioTranslationReciterId) ||
          URDU_TRANSLATION_AUDIO_RECITERS[0];
        const urduUrl = getAyahAudioUrl(urduRec, st.surah, st.ayah);
        if (urduUrl) {
          loadAndPlayUrl(urduUrl, st.surah, st.ayah, 'ayah', st.reciterId, urduRec.name, true);
          return;
        }
      }

      if (st.playbackMode === 'ayah') {
        if (st.repeatMode === 'ayah') {
          playAyah(st.surah, st.ayah);
          return;
        }
        if (st.repeatMode === 'range') {
          const lo = Math.max(1, Math.min(st.rangeStart, st.rangeEnd));
          const hi = Math.min(maxAyah, Math.max(st.rangeStart, st.rangeEnd));
          if (st.ayah < hi) {
            playAyah(st.surah, st.ayah + 1);
          } else {
            playAyah(st.surah, lo);
          }
          return;
        }
        if (st.ayah < maxAyah) {
          playAyah(st.surah, st.ayah + 1);
          return;
        }
        if (st.repeatMode === 'surah') {
          playAyah(st.surah, 1);
          return;
        }
        if (st.surah < 114) {
          playAyah(st.surah + 1, 1);
          return;
        }
        setIsPlaying(false);
        return;
      }

      // Surah-level playback ended
      if (st.repeatMode === 'surah' || st.repeatMode === 'ayah') {
        playSurah(st.surah);
      } else if (st.surah < 114) {
        playSurah(st.surah + 1);
      } else {
        setIsPlaying(false);
      }
    };

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('playing', onPlaying);
    el.addEventListener('pause', onPause);
    el.addEventListener('waiting', onWaiting);
    el.addEventListener('canplay', onCanPlay);
    el.addEventListener('error', onError);
    el.addEventListener('ended', onEnded);

    return () => {
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('waiting', onWaiting);
      el.removeEventListener('canplay', onCanPlay);
      el.removeEventListener('error', onError);
      el.removeEventListener('ended', onEnded);
    };
  }, [ensureAudio, loadAndPlayUrl, playAyah, playSurah]);

  const togglePlayPause = useCallback(() => {
    const el = ensureAudio();
    if (!hasActiveTrack || !el.src) {
      playSurah(surah);
      return;
    }
    if (el.paused) {
      el.play()
        .then(() => {
          setIsPlaying(true);
          updateMediaSession(surah, ayah, playbackMode, reciterId, true);
        })
        .catch(() => setError('Could not resume playback.'));
    } else {
      el.pause();
      setIsPlaying(false);
      updateMediaSession(surah, ayah, playbackMode, reciterId, false);
    }
  }, [ensureAudio, hasActiveTrack, playSurah, surah, ayah, playbackMode, reciterId, updateMediaSession]);

  const stopAudio = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setIsPlaying(false);
    setHasActiveTrack(false);
    setError(null);
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(seconds)) return;
    el.currentTime = Math.max(0, Math.min(seconds, el.duration || seconds));
    setCurrentTime(el.currentTime);
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    setPlaybackRateState(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  const setRangeBounds = useCallback((start: number, end: number) => {
    setRangeStart(Math.max(1, start));
    setRangeEnd(Math.max(1, end));
  }, []);

  const changeReciter = useCallback(
    (newReciterId: string) => {
      updatePreferences({ selectedReciterId: newReciterId });
      if (hasActiveTrack) {
        const rec = getReciterById(newReciterId);
        if (playbackMode === 'ayah' && rec.everyAyahFolder) {
          playAyah(surah, ayah, newReciterId);
        } else {
          playSurah(surah, newReciterId);
        }
      }
    },
    [updatePreferences, hasActiveTrack, playbackMode, playAyah, playSurah, surah, ayah]
  );

  const resumeLastAudio = useCallback(() => {
    const saved = loadAudioResume();
    if (!saved) {
      playSurah(1);
      return;
    }
    if (saved.playbackMode === 'ayah') {
      playAyah(saved.surah, saved.ayah, saved.reciterId);
    } else {
      playSurah(saved.surah, saved.reciterId);
    }
  }, [playAyah, playSurah]);

  const retryPlayback = useCallback(() => {
    if (playbackMode === 'ayah') {
      playAyah(surah, ayah);
    } else {
      playSurah(surah);
    }
  }, [playbackMode, playAyah, playSurah, surah, ayah]);

  // Register Media Session hardware/lock-screen handlers
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => togglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => togglePlayPause());
      navigator.mediaSession.setActionHandler('previoustrack', () => prevTrack());
      navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seekTo(details.seekTime);
      });
    } catch {
      // Some webviews restrict specific handlers
    }
  }, [togglePlayPause, prevTrack, nextTrack, seekTo]);

  const value = useMemo<AudioContextValue>(
    () => ({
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
      rangeStart,
      rangeEnd,
      playUrduAfterAyah,
      isPlayingUrduTrack,
      activeSourceLabel,
      resumeState,
      hasActiveTrack,
      playAyah,
      playSurah,
      togglePlayPause,
      stopAudio,
      seekTo,
      nextTrack,
      prevTrack,
      setPlaybackRate,
      setRepeatMode,
      setRangeBounds,
      setPlayUrduAfterAyah,
      changeReciter,
      resumeLastAudio,
      retryPlayback,
    }),
    [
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
      rangeStart,
      rangeEnd,
      playUrduAfterAyah,
      isPlayingUrduTrack,
      activeSourceLabel,
      resumeState,
      hasActiveTrack,
      playAyah,
      playSurah,
      togglePlayPause,
      stopAudio,
      seekTo,
      nextTrack,
      prevTrack,
      setPlaybackRate,
      setRangeBounds,
      changeReciter,
      resumeLastAudio,
      retryPlayback,
    ]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio must be used inside AudioProvider');
  return ctx;
}
