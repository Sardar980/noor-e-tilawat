import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Heart,
  Headphones,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import {
  BUNDLED_ALAFASY_SURAHS,
  getRecitersByCategory,
  RECITER_CATEGORIES,
  URDU_TRANSLATION_AUDIO_RECITERS,
  VERIFIED_RECITERS,
} from '../data/reciters';
import { downloadSurahForOffline } from '../services/offlineAudio';
import type { Reciter, ReciterCategory } from '../types';

export function RoohEQuranPage() {
  const {
    meta,
    preferences,
    updatePreferences,
    roohCategory,
    setRoohCategory,
    openTool,
    showToast,
  } = useApp();

  const {
    isPlaying,
    isLoading,
    error,
    reciterId,
    surah: playingSurah,
    playSurah,
    playAyah,
    togglePlayPause,
    changeReciter,
    setPlayUrduAfterAyah,
    retryPlayback,
  } = useAudio();

  const isUr = preferences.language === 'ur';
  const [search, setSearch] = useState('');
  const [selectedSurahByReciter, setSelectedSurahByReciter] = useState<Record<string, number>>({});
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const activeCategoryMeta = RECITER_CATEGORIES.find((c) => c.id === roohCategory);

  const displayedReciters = useMemo(() => {
    let base: Reciter[];
    if (roohCategory === 'all') {
      base = VERIFIED_RECITERS;
    } else if (roohCategory === 'favorites') {
      base = VERIFIED_RECITERS.filter((r) => preferences.favoriteReciterIds.includes(r.id));
    } else {
      base = getRecitersByCategory(roohCategory);
    }

    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.nameAr.includes(search.trim()) ||
        r.nameUr.includes(search.trim()) ||
        r.origin.toLowerCase().includes(q) ||
        r.affiliationEn.toLowerCase().includes(q)
    );
  }, [roohCategory, search, preferences.favoriteReciterIds]);

  const toggleFavorite = (id: string) => {
    const exists = preferences.favoriteReciterIds.includes(id);
    const next = exists
      ? preferences.favoriteReciterIds.filter((x) => x !== id)
      : [...preferences.favoriteReciterIds, id];
    updatePreferences({ favoriteReciterIds: next });
  };

  const getCardSurah = (rId: string) => selectedSurahByReciter[rId] || 55; // Default to Surah Ar-Rahman

  const handleDownloadCardSurah = async (r: Reciter, sn: number) => {
    const sName = meta?.surahs[sn - 1]?.englishName || `Surah ${sn}`;
    const k = `${r.id}:${sn}`;
    setDownloadingKey(k);
    try {
      await downloadSurahForOffline(r.id, sn, sName, () => {});
      showToast(
        isUr
          ? `${sName} (${r.nameUr}) آف لائن محفوظ ہو گئی`
          : `Downloaded ${sName} by ${r.name} for offline listening.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed. Please retry when online.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const categoryCounts: Record<ReciterCategory, number> = {
    makkah: getRecitersByCategory('makkah').length,
    madinah: getRecitersByCategory('madinah').length,
    pakistan: getRecitersByCategory('pakistan').length,
    international: getRecitersByCategory('international').length,
  };

  return (
    <div id="rooh-e-quran-page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* PREMIUM HERO HEADER: روحِ قرآن | ROOH-E-QURAN */}
      <section className="emerald-hero">
        <img src="/assets/hero-banner.webp" alt="" className="emerald-hero-bg" />
        <div className="emerald-hero-overlay" />
        <div className="emerald-hero-content" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <span className="status-pill gold" style={{ background: 'rgba(202,160,67,0.22)', color: 'var(--gold-400)' }}>
                <Headphones size={13} /> {VERIFIED_RECITERS.length} Verified Qaris + {URDU_TRANSLATION_AUDIO_RECITERS.length} Urdu Audio
              </span>
              <h1 style={{ margin: '10px 0 4px', fontSize: 'clamp(1.38rem, 3vw, 1.95rem)', display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                <span className="font-urdu" style={{ color: 'var(--gold-400)' }}>روحِ قرآن</span>
                <span className="font-display" style={{ letterSpacing: '0.06em' }}>ROOH-E-QURAN</span>
              </h1>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(250,246,236,0.88)' }}>
                {isUr
                  ? 'دلوں کو چھو لینے والی مستند تلاوتیں — مکہ مکرمہ، مدینہ منورہ، پاکستان اور عالمی قراء کرام'
                  : 'Heart-Touching Recitations — Verified Makkah Haram, Madinah Haram, Pakistani & International Qaris'}
              </p>
            </div>

            <button
              id="btn-rooh-to-ajmal"
              className="btn btn-gold"
              onClick={() => openTool('ajmal')}
            >
              <Sparkles size={15} /> {isUr ? 'اجمل التلاوات' : 'Ajmal-ut-Tilawat Collection'}
            </button>
          </div>

          {/* 4 Category Selector Pills + All & Favorites */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {RECITER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                id={`btn-rooh-cat-${cat.id}`}
                className={`btn btn-sm ${roohCategory === cat.id ? 'btn-gold' : ''}`}
                style={
                  roohCategory === cat.id
                    ? undefined
                    : { background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.3)' }
                }
                onClick={() => setRoohCategory(cat.id)}
              >
                <span>{isUr ? cat.titleUr : cat.titleEn.replace(' Reciters', '').replace(' & Urdu Audio', '')}</span>
                <span style={{ opacity: 0.8 }}>({categoryCounts[cat.id]})</span>
              </button>
            ))}

            <button
              id="btn-rooh-cat-all"
              className={`btn btn-sm ${roohCategory === 'all' ? 'btn-gold' : ''}`}
              style={
                roohCategory === 'all'
                  ? undefined
                  : { background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.3)' }
              }
              onClick={() => setRoohCategory('all')}
            >
              {isUr ? `تمام قراء (${VERIFIED_RECITERS.length})` : `All (${VERIFIED_RECITERS.length})`}
            </button>

            <button
              id="btn-rooh-cat-favorites"
              className={`btn btn-sm ${roohCategory === 'favorites' ? 'btn-gold' : ''}`}
              style={
                roohCategory === 'favorites'
                  ? undefined
                  : { background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(226,194,115,0.3)' }
              }
              onClick={() => setRoohCategory('favorites')}
            >
              <Heart size={13} /> {isUr ? 'پسندیدہ' : 'Favorites'} ({preferences.favoriteReciterIds.length})
            </button>
          </div>
        </div>
      </section>

      {/* AUDIO ERROR / STATUS BANNER */}
      {error && (
        <div
          className="card"
          style={{
            borderColor: '#d97706',
            background: 'rgba(217, 119, 6, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.86rem', color: '#b45309', fontWeight: 600 }}>{error}</span>
          <button className="btn btn-sm btn-gold" onClick={retryPlayback}>
            <RefreshCw size={14} /> Retry Playback
          </button>
        </div>
      )}

      {/* ACTIVE CATEGORY HEADING & SEARCH */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          {activeCategoryMeta ? (
            <>
              <div className="font-arabic" style={{ fontSize: '1.25rem', color: 'var(--gold-600)' }}>
                {activeCategoryMeta.titleAr}
              </div>
              <h2 className="section-title" style={{ marginTop: 2 }}>
                {isUr ? activeCategoryMeta.titleUr : activeCategoryMeta.titleEn}
              </h2>
              <p className="section-subtitle">
                {isUr ? activeCategoryMeta.subtitleUr : activeCategoryMeta.subtitleEn}
              </p>
            </>
          ) : (
            <>
              <h2 className="section-title">
                {roohCategory === 'favorites'
                  ? isUr
                    ? 'پسندیدہ قراء کرام'
                    : 'Your Favorite Qaris'
                  : isUr
                  ? 'تمام مستند قراء کرام'
                  : 'All Verified Quran Reciters'}
              </h2>
              <p className="section-subtitle">
                {displayedReciters.length} verified reciters with complete 114-Surah streams
              </p>
            </>
          )}
        </div>

        <div style={{ position: 'relative', flex: '1 1 230px', maxWidth: 320 }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            id="input-rooh-search"
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder={isUr ? 'قاری کا نام تلاش کریں...' : 'Search reciter name or affiliation...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* RECITER PROFILE CARDS */}
      {displayedReciters.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
          {roohCategory === 'favorites'
            ? 'No favorite reciters saved yet. Tap the heart icon on any Qari to add them here.'
            : 'No reciters matched your search.'}
        </div>
      ) : (
        <div className="grid-2">
          {displayedReciters.map((r) => {
            const isSelected = r.id === reciterId;
            const isFav = preferences.favoriteReciterIds.includes(r.id);
            const chosenSurah = getCardSurah(r.id);
            const isThisPlaying = isSelected && isPlaying && playingSurah === chosenSurah;
            const isThisLoading = isSelected && isLoading;
            const dlKey = `${r.id}:${chosenSurah}`;
            const isBundled = r.id === 'alafasy' && BUNDLED_ALAFASY_SURAHS.includes(chosenSurah);

            return (
              <article
                key={r.id}
                id={`rooh-reciter-${r.id}`}
                className={isSelected ? 'card-gold' : 'card'}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="font-arabic" style={{ fontSize: '1.22rem', color: 'var(--emerald-700)', lineHeight: 1.7 }}>
                      {r.nameAr}
                    </div>
                    <h3 style={{ margin: '2px 0 0', fontSize: '1.02rem', fontWeight: 700 }}>{r.name}</h3>
                    <div className="font-urdu" style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                      {r.nameUr}
                    </div>
                  </div>

                  <button
                    className="icon-btn"
                    onClick={() => toggleFavorite(r.id)}
                    aria-label={`Favorite ${r.name}`}
                    style={isFav ? { color: '#dc2626', borderColor: 'rgba(220,38,38,0.35)' } : undefined}
                  >
                    <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {/* Verified Haram / Country Affiliation & Style */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <span className="status-pill gold" style={{ fontSize: '0.72rem' }}>
                    {isUr ? r.affiliationUr : r.affiliationEn}
                  </span>
                  <span className="status-pill" style={{ fontSize: '0.71rem' }}>
                    114 Surahs • {r.style}
                  </span>
                  {isBundled && (
                    <span className="status-pill online" style={{ fontSize: '0.7rem' }}>
                      Offline Ready
                    </span>
                  )}
                </div>

                {/* Surah Picker + Play/Select/Download Controls */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {meta && (
                    <select
                      className="select"
                      style={{ flex: '1 1 160px', padding: '7px 10px', fontSize: '0.82rem' }}
                      value={chosenSurah}
                      onChange={(e) =>
                        setSelectedSurahByReciter((prev) => ({
                          ...prev,
                          [r.id]: Number(e.target.value),
                        }))
                      }
                      aria-label={`Choose Surah for ${r.name}`}
                    >
                      {meta.surahs.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {s.englishName} ({s.ayahCount})
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    id={`btn-rooh-play-${r.id}`}
                    className={`btn btn-sm ${isThisPlaying ? 'btn-gold' : 'btn-primary'}`}
                    onClick={() => {
                      if (isThisPlaying) {
                        togglePlayPause();
                      } else {
                        playSurah(chosenSurah, r.id);
                      }
                    }}
                  >
                    {isThisLoading ? (
                      <Loader2 size={14} className="spin" />
                    ) : isThisPlaying ? (
                      <Pause size={14} />
                    ) : (
                      <Play size={14} />
                    )}
                    <span>{isThisPlaying ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'تلاوت سنیں' : 'Play Surah'}</span>
                  </button>

                  {r.surahBaseUrl && !isBundled && (
                    <button
                      className="btn btn-sm"
                      disabled={downloadingKey === dlKey}
                      onClick={() => handleDownloadCardSurah(r, chosenSurah)}
                      title="Download selected Surah for offline listening"
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.73rem', color: 'var(--text-muted)', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                  <span>Source: {r.sourceAttribution}</span>
                  <button
                    className="btn btn-sm btn-ghost"
                    style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                    onClick={() => {
                      changeReciter(r.id);
                      showToast(`Default reciter set to ${r.name}`);
                    }}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 size={13} color="var(--emerald-600)" /> Active Qari
                      </>
                    ) : (
                      <>
                        <Volume2 size={13} /> Set Default
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* PAKISTAN URDU TRANSLATION AUDIO RECITERS SECTION (SHOWN ON PAKISTAN OR ALL) */}
      {(roohCategory === 'pakistan' || roohCategory === 'all') && (
        <section className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <span className="status-pill gold">{isUr ? 'آیت بہ آیت اردو ترجمہ آڈیو' : 'Ayah-by-Ayah Urdu Translation Audio'}</span>
            <h3 className="section-title" style={{ marginTop: 6 }}>
              {isUr ? 'پاکستانی اردو ترجمہ آڈیو قراء' : 'Pakistani Urdu Translation Audio Readers'}
            </h3>
            <p className="section-subtitle">
              {isUr
                ? 'عربی تلاوت کے ساتھ ہر آیت کا مستند اردو ترجمہ آڈیو سنیں۔'
                : 'Pair any Arabic reciter with authentic Ayah-by-Ayah Urdu translation audio.'}
            </p>
          </div>
          <div className="grid-2">
            {URDU_TRANSLATION_AUDIO_RECITERS.map((ur) => (
              <div key={ur.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{ur.name}</div>
                  <div className="font-urdu" style={{ fontSize: '0.9rem', color: 'var(--emerald-700)' }}>{ur.nameUr}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {ur.affiliationEn} • {ur.sourceAttribution}
                  </div>
                </div>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    updatePreferences({ audioTranslationReciterId: ur.id });
                    setPlayUrduAfterAyah(true);
                    playAyah(55, 1);
                    showToast(`Enabled Urdu translation audio: ${ur.name}`);
                  }}
                >
                  <Play size={13} /> Listen with Urdu
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <BrandFooter />
    </div>
  );
}
