import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Headphones,
  Heart,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import { useAudio, type RepeatMode } from '../context/AudioContext';
import {
  BUNDLED_ALAFASY_SURAHS,
  getReciterById,
  URDU_TRANSLATION_AUDIO_RECITERS,
  VERIFIED_RECITERS,
} from '../data/reciters';
import {
  cancelSurahDownload,
  clearAllDownloadedAudio,
  deleteDownloadedSurah,
  downloadSurahForOffline,
  formatBytes,
  listDownloadedAudio,
  makeAudioKey,
  type DownloadedAudioRecord,
} from '../services/offlineAudio';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AudioPage({ initialSection = 'player' }: { initialSection?: 'player' | 'reciters' | 'downloads' }) {
  const { meta, preferences, updatePreferences, openTool, showToast } = useApp();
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
    rangeStart,
    rangeEnd,
    playUrduAfterAyah,
    isPlayingUrduTrack,
    activeSourceLabel,
    resumeState,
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
  } = useAudio();

  const isUr = preferences.language === 'ur';
  const [section, setSection] = useState<'player' | 'reciters' | 'downloads'>(initialSection);
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [surahSearch, setSurahSearch] = useState('');
  const [downloads, setDownloads] = useState<DownloadedAudioRecord[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const refreshDownloads = useCallback(async () => {
    const list = await listDownloadedAudio();
    setDownloads(list);
  }, []);

  useEffect(() => {
    refreshDownloads();
  }, [refreshDownloads]);

  const reciter = getReciterById(reciterId);
  const activeSurahMeta = meta?.surahs[surah - 1];
  const downloadedIds = useMemo(() => new Set(downloads.map((d) => d.id)), [downloads]);
  const totalDownloadedBytes = useMemo(() => downloads.reduce((acc, d) => acc + d.sizeBytes, 0), [downloads]);

  const filteredReciters = useMemo(() => {
    if (regionFilter === 'All') return VERIFIED_RECITERS;
    if (regionFilter === 'Favorites') {
      return VERIFIED_RECITERS.filter((r) => preferences.favoriteReciterIds.includes(r.id));
    }
    if (regionFilter === 'International') {
      return VERIFIED_RECITERS.filter((r) => r.category === 'international');
    }
    return VERIFIED_RECITERS.filter(
      (r) => r.region === regionFilter || r.category === regionFilter.toLowerCase()
    );
  }, [regionFilter, preferences.favoriteReciterIds]);

  const filteredSurahs = useMemo(() => {
    if (!meta) return [];
    const q = surahSearch.trim().toLowerCase();
    if (!q) return meta.surahs;
    return meta.surahs.filter(
      (s) =>
        String(s.number) === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(surahSearch.trim())
    );
  }, [meta, surahSearch]);

  const toggleFavReciter = (id: string) => {
    const exists = preferences.favoriteReciterIds.includes(id);
    const next = exists
      ? preferences.favoriteReciterIds.filter((x) => x !== id)
      : [...preferences.favoriteReciterIds, id];
    updatePreferences({ favoriteReciterIds: next });
  };

  const handleDownloadSurah = async (sn: number, name: string) => {
    const key = makeAudioKey(reciter.id, sn);
    setProgressMap((prev) => ({ ...prev, [key]: 1 }));
    try {
      await downloadSurahForOffline(reciter.id, sn, name, (pct) => {
        setProgressMap((prev) => ({ ...prev, [key]: pct }));
      });
      await refreshDownloads();
      showToast(isUr ? `${name} آف لائن محفوظ ہو گئی` : `Downloaded ${name} (${reciter.name}) for offline listening.`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        showToast('Download cancelled safely.');
      } else {
        showToast(err instanceof Error ? err.message : 'Download failed. Check your connection and retry.');
      }
    } finally {
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.35rem' }}>
            {isUr ? 'آڈیو قرآن اور مستند قراء' : 'Quran Audio & Verified Reciters'}
          </h1>
          <p className="section-subtitle">
            {isUr
              ? 'مکہ، مدینہ، پاکستان اور مصر کے مستند قراء • آف لائن ڈاؤن لوڈز • لاک اسکرین کنٹرولز'
              : 'Verified Makkah, Madinah, Pakistani & Egyptian Qaris • Offline Downloads • Background & Lock-Screen Controls'}
          </p>
        </div>

        <div className="segmented">
          <button
            id="tab-audio-player"
            className={`segmented-btn ${section === 'player' ? 'active' : ''}`}
            onClick={() => setSection('player')}
          >
            {isUr ? 'آڈیو پلیئر' : 'Player & Surahs'}
          </button>
          <button
            id="tab-audio-reciters"
            className={`segmented-btn ${section === 'reciters' ? 'active' : ''}`}
            onClick={() => setSection('reciters')}
          >
            {isUr ? `قراء (${VERIFIED_RECITERS.length})` : `Reciters (${VERIFIED_RECITERS.length})`}
          </button>
          <button
            id="tab-audio-downloads"
            className={`segmented-btn ${section === 'downloads' ? 'active' : ''}`}
            onClick={() => setSection('downloads')}
          >
            {isUr ? `ڈاؤن لوڈز (${downloads.length})` : `Downloads (${downloads.length})`}
          </button>
        </div>
      </div>

      {/* FEATURED AUDIO LIBRARIES: ROOH-E-QURAN & AJMAL-UT-TILAWAT */}
      <div className="grid-2">
        <button
          className="card-gold"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer' }}
          onClick={() => openTool('rooh')}
        >
          <div>
            <span className="status-pill gold" style={{ fontSize: '0.7rem' }}>روحِ قرآن • 4 Categories</span>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: 4 }}>Rooh-e-Quran — Reciters Library</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Makkah, Madinah, Pakistani & International Qaris</div>
          </div>
          <div className="tool-icon-wrap"><Headphones size={20} /></div>
        </button>

        <button
          className="card-gold"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer' }}
          onClick={() => openTool('ajmal')}
        >
          <div>
            <span className="status-pill gold" style={{ fontSize: '0.7rem' }}>أَجْمَلُ التِّلَاوَاتِ</span>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: 4 }}>Ajmal-ut-Tilawat — Special Surahs</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Ar-Rahman, Yaseen, Mulk, Kahf, Maryam & Reciter Dropdown</div>
          </div>
          <div className="tool-icon-wrap"><Sparkles size={20} /></div>
        </button>
      </div>

      {/* ACTIVE PLAYER HERO CARD */}
      <section className="emerald-hero">
        <div className="emerald-hero-content" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <span className="status-pill gold" style={{ background: 'rgba(202,162,70,0.2)', color: 'var(--gold-400)' }}>
                {activeSourceLabel || reciter.sourceAttribution}
              </span>
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.35rem' }}>
                {activeSurahMeta ? `${activeSurahMeta.number}. ${activeSurahMeta.englishName}` : `Surah ${surah}`}
                {playbackMode === 'ayah' ? ` — Ayah ${ayah}` : ''}
                {isPlayingUrduTrack ? ' (Urdu Audio)' : ''}
              </h2>
              <div style={{ fontSize: '0.88rem', color: 'rgba(250,246,236,0.82)' }}>
                {reciter.name} • {reciter.origin}
              </div>
            </div>
            {activeSurahMeta && (
              <div className="font-arabic" style={{ fontSize: '2rem', color: 'var(--gold-400)' }}>
                {activeSurahMeta.name}
              </div>
            )}
          </div>

          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'rgba(217, 119, 6, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.84rem' }}>{error}</span>
              <button className="btn btn-sm btn-gold" onClick={retryPlayback}>
                <RefreshCw size={14} /> Retry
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
              style={{ width: '100%', accentColor: '#dfc071', cursor: 'pointer' }}
              aria-label="Audio seek bar"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'rgba(250,246,236,0.78)' }}>
              <span>{formatTime(currentTime)}</span>
              <span>{isLoading ? 'Buffering...' : formatTime(duration)}</span>
            </div>
          </div>

          {/* Primary Transport Controls */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="btn btn-sm" onClick={prevTrack} aria-label="Previous track">
                <SkipBack size={16} />
              </button>
              <button
                id="btn-audio-main-play"
                className="btn btn-gold"
                style={{ padding: '11px 24px', borderRadius: 999 }}
                onClick={togglePlayPause}
              >
                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                <span>{isPlaying ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'تلاوت چلائیں' : 'Play'}</span>
              </button>
              <button className="btn btn-sm" onClick={nextTrack} aria-label="Next track">
                <SkipForward size={16} />
              </button>
              <button className="btn btn-sm" onClick={stopAudio} aria-label="Stop audio">
                <Square size={15} />
              </button>
            </div>

            {/* Playback Mode & Speed */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="btn btn-sm"
                onClick={() => (playbackMode === 'surah' ? playAyah(surah, ayah) : playSurah(surah))}
              >
                {playbackMode === 'surah'
                  ? isUr
                    ? 'آیت بہ آیت موڈ'
                    : 'Switch to Ayah-by-Ayah'
                  : isUr
                  ? 'مکمل سورۃ موڈ'
                  : 'Switch to Full Surah'}
              </button>

              <select
                className="select"
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem', background: 'rgba(4,29,21,0.75)', color: '#faf5e8' }}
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

              {resumeState && (
                <button className="btn btn-sm" onClick={resumeLastAudio}>
                  {isUr ? 'آخری پوزیشن' : `Resume S${resumeState.surah}:${resumeState.ayah}`}
                </button>
              )}
            </div>
          </div>

          {/* Repeat & Urdu Translation Audio Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              paddingTop: 12,
              borderTop: '1px solid rgba(223, 192, 113, 0.2)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Repeat size={15} color="#dfc071" />
              {(['off', 'ayah', 'surah', 'range'] as RepeatMode[]).map((rm) => (
                <button
                  key={rm}
                  className={`btn btn-sm ${repeatMode === rm ? 'btn-gold' : ''}`}
                  onClick={() => setRepeatMode(rm)}
                >
                  {rm === 'off'
                    ? 'No Repeat'
                    : rm === 'ayah'
                    ? 'Repeat Ayah'
                    : rm === 'surah'
                    ? 'Repeat Surah'
                    : 'Repeat Range'}
                </button>
              ))}
              {repeatMode === 'range' && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number"
                    min={1}
                    max={activeSurahMeta?.ayahCount || 286}
                    value={rangeStart}
                    onChange={(e) => setRangeBounds(Number(e.target.value) || 1, rangeEnd)}
                    className="input"
                    style={{ width: 68, padding: '5px 8px', background: 'rgba(4,29,21,0.75)', color: '#fff' }}
                    aria-label="Range start ayah"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min={1}
                    max={activeSurahMeta?.ayahCount || 286}
                    value={rangeEnd}
                    onChange={(e) => setRangeBounds(rangeStart, Number(e.target.value) || 7)}
                    className="input"
                    style={{ width: 68, padding: '5px 8px', background: 'rgba(4,29,21,0.75)', color: '#fff' }}
                    aria-label="Range end ayah"
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={playUrduAfterAyah}
                  onChange={(e) => setPlayUrduAfterAyah(e.target.checked)}
                />
                <span>{isUr ? 'ہر آیت کے بعد اردو ترجمہ آڈیو' : 'Play Urdu Audio After Each Ayah'}</span>
              </label>
              {playUrduAfterAyah && (
                <select
                  className="select"
                  style={{ width: 'auto', padding: '5px 9px', fontSize: '0.78rem', background: 'rgba(4,29,21,0.75)', color: '#fff' }}
                  value={preferences.audioTranslationReciterId || URDU_TRANSLATION_AUDIO_RECITERS[0].id}
                  onChange={(e) => updatePreferences({ audioTranslationReciterId: e.target.value })}
                >
                  {URDU_TRANSLATION_AUDIO_RECITERS.map((urRec) => (
                    <option key={urRec.id} value={urRec.id}>
                      {urRec.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: RECITER SELECTION */}
      {section === 'reciters' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['All', 'Makkah', 'Madinah', 'Pakistan', 'International', 'Favorites'].map((reg) => (
              <button
                key={reg}
                className={`btn btn-sm ${regionFilter === reg ? 'btn-primary' : ''}`}
                onClick={() => setRegionFilter(reg)}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="grid-2">
            {filteredReciters.map((r) => {
              const selected = r.id === reciterId;
              const isFav = preferences.favoriteReciterIds.includes(r.id);
              return (
                <div
                  key={r.id}
                  id={`reciter-card-${r.id}`}
                  className={selected ? 'card-gold' : 'card'}
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{r.name}</div>
                      <div className="font-urdu" style={{ fontSize: '0.92rem', color: 'var(--emerald-700)', lineHeight: 1.7 }}>
                        {r.nameUr}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {r.origin} • {r.style}
                      </div>
                    </div>
                    <button
                      className="icon-btn"
                      onClick={() => toggleFavReciter(r.id)}
                      aria-label={`Favorite ${r.name}`}
                      style={isFav ? { color: '#dc2626', borderColor: 'rgba(220,38,38,0.35)' } : undefined}
                    >
                      <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Verified: {r.sourceAttribution}
                      {r.bundledSurahs ? ` • ${r.bundledSurahs.length} Daily Surahs Offline` : ''}
                    </span>
                    <button
                      className={`btn btn-sm ${selected ? 'btn-gold' : 'btn-primary'}`}
                      onClick={() => {
                        changeReciter(r.id);
                        showToast(`Active reciter switched to ${r.name}`);
                      }}
                    >
                      <Volume2 size={14} /> {selected ? 'Selected' : 'Select & Play'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION: SURAH PLAYLIST + SELECTIVE DOWNLOADS */}
      {section === 'player' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder={isUr ? 'سورۃ تلاش کریں...' : 'Search Surah to play or download...'}
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
              />
            </div>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 220 }}
              value={reciterId}
              onChange={(e) => changeReciter(e.target.value)}
              aria-label="Active reciter"
            >
              {VERIFIED_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.region})
                </option>
              ))}
            </select>
          </div>

          <div className="grid-2">
            {filteredSurahs.map((s) => {
              const key = makeAudioKey(reciter.id, s.number);
              const isBundled = reciter.id === 'alafasy' && BUNDLED_ALAFASY_SURAHS.includes(s.number);
              const isDl = downloadedIds.has(key);
              const dlPct = progressMap[key];
              const isCurrent = surah === s.number && isPlaying;

              return (
                <div
                  key={s.number}
                  className={isCurrent ? 'card-gold' : 'card'}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 14px' }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.92rem' }}>
                        {s.number}. {s.englishName}
                      </strong>
                      {isBundled && <span className="status-pill online" style={{ padding: '2px 7px', fontSize: '0.68rem' }}>Bundled Offline</span>}
                      {!isBundled && isDl && <span className="status-pill gold" style={{ padding: '2px 7px', fontSize: '0.68rem' }}>Downloaded</span>}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {s.name} • {s.ayahCount} Ayahs
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => (isCurrent ? togglePlayPause() : playSurah(s.number))}
                      aria-label={`Play Surah ${s.englishName}`}
                    >
                      {isCurrent ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    {reciter.everyAyahFolder && (
                      <button
                        className="btn btn-sm"
                        onClick={() => playAyah(s.number, 1)}
                        title="Play Ayah-by-Ayah"
                      >
                        Ayah
                      </button>
                    )}
                    {!isBundled && !isDl && dlPct === undefined && reciter.surahBaseUrl && (
                      <button
                        className="btn btn-sm"
                        onClick={() => handleDownloadSurah(s.number, s.englishName)}
                        aria-label={`Download ${s.englishName}`}
                        title="Download Surah for offline listening"
                      >
                        <Download size={14} />
                      </button>
                    )}
                    {dlPct !== undefined && (
                      <button
                        className="btn btn-sm"
                        onClick={() => cancelSurahDownload(reciter.id, s.number)}
                        title="Cancel download"
                      >
                        {dlPct}% <X size={12} />
                      </button>
                    )}
                    {isDl && <CheckCircle2 size={16} color="var(--emerald-600)" />}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION: OFFLINE DOWNLOAD MANAGER */}
      {section === 'downloads' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-gold" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="section-title">{isUr ? 'آف لائن آڈیو اسٹوریج' : 'Offline Audio Storage Manager'}</h2>
              <p className="section-subtitle">
                {downloads.length} user-downloaded recitations ({formatBytes(totalDownloadedBytes)}) + 11 Bundled Daily Surahs (Alafasy) + 4 Bundled Adhans
              </p>
            </div>
            {downloads.length > 0 && (
              <button
                className="btn btn-sm"
                onClick={async () => {
                  await clearAllDownloadedAudio();
                  await refreshDownloads();
                  showToast('Cleared all downloaded audio files.');
                }}
              >
                <Trash2 size={14} /> Clear Downloads
              </button>
            )}
          </div>

          {downloads.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>
                No extra recitations downloaded yet. Your app already includes 11 Daily Surahs (Alafasy) and 4 Adhan recordings offline. Select any Surah in the Player tab to save it for offline listening.
              </p>
              <button className="btn btn-primary" onClick={() => setSection('player')}>
                Browse Surahs to Download
              </button>
            </div>
          ) : (
            <div className="grid-2">
              {downloads.map((d) => (
                <div key={d.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {d.surahNumber}. {d.surahName}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {d.reciterName} • {formatBytes(d.sizeBytes)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-sm btn-primary" onClick={() => playSurah(d.surahNumber, d.reciterId)}>
                      <Play size={14} /> Play
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={async () => {
                        await deleteDownloadedSurah(d.id);
                        await refreshDownloads();
                        showToast(`Deleted ${d.surahName} offline file.`);
                      }}
                      aria-label={`Delete ${d.surahName}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <BrandFooter />
    </div>
  );
}
