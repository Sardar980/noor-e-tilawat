import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Pause,
  Play,
  Share2,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { SEVEN_MANZILS } from '../data/manzils';
import { getReciterById } from '../data/reciters';
import {
  loadMushaf15Line,
  loadSurahTafsir,
  loadTranslation,
  TAFSIR_EDITIONS,
  toArabicIndicDigits,
  TRANSLATION_EDITIONS,
} from '../services/quranData';
import type {
  Mushaf15LineDataset,
  MushafDisplayMode,
  TafsirEdition,
  TranslationEdition,
} from '../types';

interface Props {
  initialPage?: number;
  onPageChange?: (page: number) => void;
}

export function MadinahMushafReader({ initialPage, onPageChange }: Props) {
  const {
    meta,
    preferences,
    updatePreferences,
    lastRead,
    markReadPosition,
    bookmarks,
    toggleBookmark,
    navigateBack,
    showToast,
  } = useApp();

  const {
    isPlaying,
    surah: playingSurah,
    ayah: playingAyah,
    playbackMode,
    playAyah,
    playSurah,
    togglePlayPause,
    reciterId,
  } = useAudio();

  const isUr = preferences.language === 'ur';
  const [dataset, setDataset] = useState<Mushaf15LineDataset | null>(null);
  const [translationMap, setTranslationMap] = useState<Record<string, string[]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [pageNum, setPageNum] = useState<number>(() =>
    Math.max(1, Math.min(604, initialPage || lastRead.page || 1))
  );
  const [pageInput, setPageInput] = useState<string>(() =>
    String(Math.max(1, Math.min(604, initialPage || lastRead.page || 1)))
  );
  const [turnDir, setTurnDir] = useState<'next' | 'prev' | 'none'>('none');
  const [selectedVerse, setSelectedVerse] = useState<{ s: number; a: number } | null>(null);

  // Tafseer cache for Mode 3
  const [tafsirCache, setTafsirCache] = useState<
    Record<string, { ayahs: Record<string, string>; source: string; error?: string }>
  >({});
  const [tafsirLoading, setTafsirLoading] = useState(false);

  // Touch swipe tracking
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Sync external initialPage updates (e.g. Resume Reading or Page Jump)
  useEffect(() => {
    if (initialPage && initialPage >= 1 && initialPage <= 604) {
      setPageNum(initialPage);
      setPageInput(String(initialPage));
    }
  }, [initialPage]);

  // Load verified 15-line Madinah Mushaf JSON
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(null);
    loadMushaf15Line()
      .then((d) => {
        if (!mounted) return;
        setDataset(d);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load 15-Line Madinah Mushaf dataset.');
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Load translation whenever Urdu/Tafsir display mode is active
  useEffect(() => {
    if (preferences.mushafDisplayMode === 'arabic-only') return;
    let mounted = true;
    loadTranslation(preferences.translationEdition)
      .then((t) => {
        if (mounted) setTranslationMap(t);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [preferences.mushafDisplayMode, preferences.translationEdition]);

  const pageData = dataset?.pages[String(pageNum)] || null;

  // Unique verses appearing on the current page (in Mushaf order)
  const pageVerses = useMemo(() => {
    if (!pageData) return [];
    const seen = new Set<string>();
    const list: Array<{ s: number; a: number }> = [];
    for (const entry of pageData.lines) {
      if (entry.type !== 'line') continue;
      for (const seg of entry.segs) {
        const key = `${seg.s}:${seg.a}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ s: seg.s, a: seg.a });
        }
      }
    }
    return list;
  }, [pageData]);

  // Auto-load Tafseer for Surahs on the current page when in Arabic + Urdu + Tafseer mode
  useEffect(() => {
    if (preferences.mushafDisplayMode !== 'arabic-urdu-tafsir' || !pageData) return;
    const surahsToFetch = pageData.surahs.filter(
      (sn) => !tafsirCache[`${preferences.tafsirEdition}:${sn}`]
    );
    if (surahsToFetch.length === 0) return;

    let mounted = true;
    setTafsirLoading(true);
    Promise.all(
      surahsToFetch.map(async (sn) => ({
        sn,
        res: await loadSurahTafsir(preferences.tafsirEdition, sn),
      }))
    )
      .then((results) => {
        if (!mounted) return;
        setTafsirCache((prev) => {
          const next = { ...prev };
          for (const item of results) {
            next[`${preferences.tafsirEdition}:${item.sn}`] = item.res;
          }
          return next;
        });
        setTafsirLoading(false);
      })
      .catch(() => {
        if (mounted) setTafsirLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [preferences.mushafDisplayMode, preferences.tafsirEdition, pageData, tafsirCache]);

  const goToPage = useCallback(
    (target: number, dir: 'next' | 'prev' | 'none' = 'none') => {
      const clamped = Math.max(1, Math.min(604, target));
      setTurnDir(dir);
      setPageNum(clamped);
      setPageInput(String(clamped));
      setSelectedVerse(null);
      onPageChange?.(clamped);

      const targetData = dataset?.pages[String(clamped)];
      if (targetData) {
        const firstLine = targetData.lines.find((l) => l.type === 'line');
        const firstSeg = firstLine && firstLine.type === 'line' ? firstLine.segs[0] : null;
        markReadPosition(
          firstSeg?.s || targetData.surahs[0] || 1,
          firstSeg?.a || 1,
          clamped,
          targetData.j,
          false
        );
      }
    },
    [dataset, markReadPosition, onPageChange]
  );

  // Keyboard navigation (Left/Right arrows)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        if (pageNum > 1) goToPage(pageNum - 1, 'prev');
      } else if (e.key === 'ArrowLeft') {
        if (pageNum < 604) goToPage(pageNum + 1, 'next');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pageNum, goToPage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      // Natural Arabic book swipe: swipe right -> next page; swipe left -> previous page
      if (dx > 0 && pageNum < 604) {
        goToPage(pageNum + 1, 'next');
      } else if (dx < 0 && pageNum > 1) {
        goToPage(pageNum - 1, 'prev');
      }
    }
  };

  const pageBookmarkRef = `page:${pageNum}`;
  const isPageBookmarked = bookmarks.some(
    (b) => b.kind === 'position' && b.refId === pageBookmarkRef
  );

  const primarySurahNum = pageData?.surahs[0] || 1;
  const primarySurahMeta = meta?.surahs[primarySurahNum - 1];
  const activeReciter = getReciterById(reciterId);
  const activeTranslationInfo =
    TRANSLATION_EDITIONS.find((e) => e.id === preferences.translationEdition) || TRANSLATION_EDITIONS[0];
  const activeTafsirInfo =
    TAFSIR_EDITIONS.find((e) => e.id === preferences.tafsirEdition) || TAFSIR_EDITIONS[0];

  const handleTogglePageBookmark = () => {
    const surahNames = (pageData?.surahs || [1])
      .map((sn) => meta?.surahs[sn - 1]?.englishName || `Surah ${sn}`)
      .join(', ');
    const added = toggleBookmark({
      kind: 'position',
      surahNumber: primarySurahNum,
      ayahNumber: pageVerses[0]?.a || 1,
      refId: pageBookmarkRef,
      title: `Mushaf Page ${pageNum} — ${surahNames}`,
      note: `Para ${pageData?.j || 1} • Manzil ${pageData?.m || 1} • Ruku ${pageData?.r || 1}`,
    });
    showToast(
      added
        ? isUr
          ? `صفحہ ${pageNum} بک مارک ہو گیا`
          : `Bookmarked Mushaf Page ${pageNum}`
        : isUr
        ? `صفحہ ${pageNum} بک مارک سے ہٹا دیا گیا`
        : `Removed bookmark for Page ${pageNum}`
    );
  };

  const handleToggleVerseBookmark = (s: number, a: number) => {
    const refId = `${s}:${a}`;
    const sMeta = meta?.surahs[s - 1];
    const added = toggleBookmark({
      kind: 'ayah',
      surahNumber: s,
      ayahNumber: a,
      refId,
      title: `${sMeta?.englishName || `Surah ${s}`} ${refId}`,
      note: `Mushaf Page ${pageNum} • Para ${pageData?.j || 1}`,
    });
    showToast(
      added
        ? isUr
          ? `آیت ${refId} بک مارک ہو گئی`
          : `Bookmarked ${sMeta?.englishName || `Surah ${s}`} ${refId}`
        : isUr
        ? 'بک مارک ہٹا دیا گیا'
        : 'Bookmark removed'
    );
  };

  const handleSharePageVerse = async (s: number, a: number) => {
    const sMeta = meta?.surahs[s - 1];
    const tr = translationMap?.[String(s)]?.[a - 1] || '';
    const text = `Holy Quran — ${sMeta?.englishName || `Surah ${s}`} (${s}:${a}), Mushaf Page ${pageNum}\n${tr ? `\n${tr}\n— ${activeTranslationInfo.nameEn}\n` : ''}Shared via نورِ تلاوت | Noor-e-Tilawat`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Quran ${s}:${a}`, text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast(isUr ? 'حوالہ کاپی ہو گیا' : `Copied reference Quran ${s}:${a}.`);
      }
    } catch {
      // dismissed
    }
  };

  const isOpeningDoubleFrame = pageNum === 1 || pageNum === 2;
  const zoom = preferences.mushafZoom || 1;

  return (
    <div id="madinah-mushaf-container" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* MUSHAF CONTROL TOOLBAR */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '14px 16px' }}>
        {/* Row 1: Back, 3 Reading Modes, Zoom & Bookmark Page */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button id="btn-mushaf-back" className="btn btn-sm" onClick={navigateBack}>
            <ArrowLeft size={15} /> {isUr ? 'واپس' : 'Back'}
          </button>

          {/* 3 Authentic Reading Modes */}
          <div className="segmented" role="tablist" aria-label="Mushaf Reading Mode">
            {(
              [
                { id: 'arabic-only', en: 'Arabic Mushaf', ur: 'صرف عربی مصحف' },
                { id: 'arabic-urdu', en: 'Mushaf + Urdu', ur: 'مصحف + اردو ترجمہ' },
                { id: 'arabic-urdu-tafsir', en: 'Mushaf + Urdu + Tafseer', ur: 'مصحف + ترجمہ + تفسیر' },
              ] as Array<{ id: MushafDisplayMode; en: string; ur: string }>
            ).map((mode) => (
              <button
                key={mode.id}
                id={`btn-mushaf-mode-${mode.id}`}
                className={`segmented-btn ${preferences.mushafDisplayMode === mode.id ? 'active' : ''}`}
                onClick={() => updatePreferences({ mushafDisplayMode: mode.id })}
              >
                {isUr ? mode.ur : mode.en}
              </button>
            ))}
          </div>

          {/* Zoom + Bookmark + Play */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              id="btn-mushaf-zoom-out"
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={() =>
                updatePreferences({ mushafZoom: Math.max(0.8, Number((zoom - 0.1).toFixed(2))) })
              }
              aria-label="Zoom out Mushaf"
              title="Zoom Out"
            >
              <ZoomOut size={15} />
            </button>
            <span
              id="mushaf-zoom-label"
              style={{ fontSize: '0.78rem', fontWeight: 700, minWidth: 42, textAlign: 'center' }}
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              id="btn-mushaf-zoom-in"
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={() =>
                updatePreferences({ mushafZoom: Math.min(1.4, Number((zoom + 0.1).toFixed(2))) })
              }
              aria-label="Zoom in Mushaf"
              title="Zoom In"
            >
              <ZoomIn size={15} />
            </button>

            <button
              id="btn-mushaf-bookmark-page"
              className={`btn btn-sm ${isPageBookmarked ? 'btn-gold' : ''}`}
              onClick={handleTogglePageBookmark}
              title="Bookmark this Mushaf Page"
            >
              <Bookmark size={14} fill={isPageBookmarked ? 'currentColor' : 'none'} />
              <span>{isPageBookmarked ? (isUr ? 'محفوظ' : 'Saved') : isUr ? 'صفحہ محفوظ' : 'Save Page'}</span>
            </button>

            <button
              id="btn-mushaf-play-page"
              className="btn btn-sm btn-primary"
              onClick={() => playSurah(primarySurahNum)}
              title={`Play ${primarySurahMeta?.englishName || `Surah ${primarySurahNum}`} (${activeReciter.name})`}
            >
              <Volume2 size={14} />
              <span>{isUr ? 'تلاوت' : 'Listen'}</span>
            </button>
          </div>
        </div>

        {/* Row 2: Page / Surah / Para / Manzil Quick Navigation */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
            alignItems: 'center',
          }}
        >
          {/* Jump to Page */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(pageInput);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604) {
                goToPage(parsed, parsed > pageNum ? 'next' : 'prev');
              }
            }}
            style={{ display: 'flex', gap: 6, alignItems: 'center' }}
          >
            <input
              id="input-mushaf-page"
              type="number"
              min={1}
              max={604}
              className="input"
              style={{ padding: '7px 10px', fontSize: '0.84rem' }}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Mushaf Page Number (1-604)"
              placeholder="Page 1–604"
            />
            <button id="btn-mushaf-go-page" type="submit" className="btn btn-sm btn-primary">
              Go
            </button>
          </form>

          {/* Jump to Surah */}
          {meta && (
            <select
              id="select-mushaf-surah"
              className="select"
              style={{ padding: '7px 10px', fontSize: '0.83rem' }}
              value={primarySurahNum}
              onChange={(e) => {
                const sn = Number(e.target.value);
                const sMeta = meta.surahs[sn - 1];
                if (sMeta) goToPage(sMeta.startPage, 'none');
              }}
              aria-label="Jump to Surah in Mushaf"
            >
              {meta.surahs.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.englishName} (p.{s.startPage})
                </option>
              ))}
            </select>
          )}

          {/* Jump to Para / Juz */}
          {meta && (
            <select
              id="select-mushaf-juz"
              className="select"
              style={{ padding: '7px 10px', fontSize: '0.83rem' }}
              value={pageData?.j || 1}
              onChange={(e) => {
                const jn = Number(e.target.value);
                const jMeta = meta.juzs[jn - 1];
                if (jMeta) goToPage(jMeta.startPage, 'none');
              }}
              aria-label="Jump to Para in Mushaf"
            >
              {meta.juzs.map((j) => (
                <option key={j.juz} value={j.juz}>
                  {isUr ? `پارہ ${j.juz} (صفحہ ${j.startPage})` : `Para / Juz ${j.juz} (p.${j.startPage})`}
                </option>
              ))}
            </select>
          )}

          {/* Jump to Manzil */}
          {meta && (
            <select
              id="select-mushaf-manzil"
              className="select"
              style={{ padding: '7px 10px', fontSize: '0.83rem' }}
              value={pageData?.m || 1}
              onChange={(e) => {
                const mn = Number(e.target.value);
                const mInfo = SEVEN_MANZILS[mn - 1];
                const sMeta = mInfo ? meta.surahs[mInfo.startSurah - 1] : null;
                if (sMeta) goToPage(sMeta.startPage, 'none');
              }}
              aria-label="Jump to Manzil in Mushaf"
            >
              {SEVEN_MANZILS.map((m) => (
                <option key={m.manzil} value={m.manzil}>
                  {isUr ? `منزل ${m.manzil}` : `Manzil ${m.manzil}`} ({m.startSurah}–{m.endSurah})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* PREV / NEXT MUSHAF PAGE BAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button
          id="btn-mushaf-prev-page"
          className="btn btn-sm"
          disabled={pageNum <= 1}
          onClick={() => goToPage(pageNum - 1, 'prev')}
        >
          <ChevronLeft size={16} />
          <span>{isUr ? `پچھلا صفحہ (${Math.max(1, pageNum - 1)})` : `Previous Page (${Math.max(1, pageNum - 1)})`}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span className="status-pill gold">
            <BookOpen size={13} /> Page {pageNum} / 604
          </span>
          {pageData && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Para {pageData.j} • Manzil {pageData.m} • Ruku {pageData.r} • KFGQPC 15-Line
            </span>
          )}
        </div>

        <button
          id="btn-mushaf-next-page"
          className="btn btn-sm btn-primary"
          disabled={pageNum >= 604}
          onClick={() => goToPage(pageNum + 1, 'next')}
        >
          <span>{isUr ? `اگلا صفحہ (${Math.min(604, pageNum + 1)})` : `Next Page (${Math.min(604, pageNum + 1)})`}</span>
          <ChevronRight size={16} />
        </button>
      </div>

      {/* AUTHENTIC FULL-PAGE 15-LINE MADINAH MUSHAF SHEET */}
      {loading ? (
        <div className="madinah-page-outer" style={{ textAlign: 'center', padding: '64px 24px' }}>
          <div className="font-arabic" style={{ fontSize: '1.6rem', color: 'var(--gold-500)', marginBottom: 8 }}>
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </div>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Loading verified King Fahd 15-Line Madinah Mushaf (604 pages)...
          </p>
        </div>
      ) : loadError || !pageData ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', color: '#dc2626' }}>
          {loadError || 'Unable to render Mushaf page.'}
        </div>
      ) : (
        <article
          id="madinah-mushaf-sheet"
          key={`page-${pageNum}`}
          className={`madinah-page-outer ${turnDir === 'next' ? 'page-turn-next' : turnDir === 'prev' ? 'page-turn-prev' : ''}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-label={`Madinah Mushaf Page ${pageNum}`}
        >
          {/* Ornamental Corner Medallions */}
          <span className="mushaf-corner tl" aria-hidden="true">✦</span>
          <span className="mushaf-corner tr" aria-hidden="true">✦</span>
          <span className="mushaf-corner bl" aria-hidden="true">✦</span>
          <span className="mushaf-corner br" aria-hidden="true">✦</span>

          <div className="madinah-page-inner">
            {/* Running Printed Header inside Mushaf Border (RTL) */}
            <header className="madinah-running-header" dir="rtl">
              <div className="madinah-header-cell">
                <span className="font-arabic" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  {pageData.surahs
                    .map((sn) => meta?.surahs[sn - 1]?.name || `سورة ${sn}`)
                    .join('  •  ')}
                </span>
              </div>
              <div className="madinah-header-meta">
                <span>منزل {toArabicIndicDigits(pageData.m)}</span>
                <span>•</span>
                <span>ركوع {toArabicIndicDigits(pageData.r)}</span>
              </div>
              <div className="madinah-header-cell" style={{ textAlign: 'left' }}>
                <span className="font-arabic" style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                  الْجُزْءُ {toArabicIndicDigits(pageData.j)}
                </span>
              </div>
            </header>

            {/* Exact 15-Line Printed Mushaf Canvas */}
            <div
              className={`madinah-lines-canvas ${isOpeningDoubleFrame ? 'opening-framed' : ''}`}
              dir="rtl"
              style={{ ['--mushaf-zoom' as string]: zoom }}
            >
              {pageData.lines.map((entry, idx) => {
                if (entry.type === 'surah_header') {
                  const sMeta = meta?.surahs[entry.s - 1];
                  return (
                    <div key={`sh-${entry.s}-${idx}`} className="madinah-surah-cartouche">
                      <span className="cartouche-side">
                        {sMeta?.revelationType === 'Medinan' ? 'مدنية' : 'مكية'}
                      </span>
                      <span className="cartouche-title font-quran">
                        {sMeta?.name || `سورة ${entry.s}`}
                      </span>
                      <span className="cartouche-side">
                        آياتها {toArabicIndicDigits(sMeta?.ayahCount || 0)}
                      </span>
                    </div>
                  );
                }

                if (entry.type === 'bismillah') {
                  return (
                    <div key={`bis-${entry.s}-${idx}`} className="madinah-bismillah-line font-quran">
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </div>
                  );
                }

                return (
                  <div
                    key={`ln-${entry.n}-${idx}`}
                    className={`madinah-script-line font-quran ${isOpeningDoubleFrame ? 'centered-line' : ''}`}
                    data-line-number={entry.n}
                  >
                    {entry.segs.map((seg, sIdx) => {
                      const isSelected =
                        selectedVerse?.s === seg.s && selectedVerse?.a === seg.a;
                      const isThisPlaying =
                        isPlaying &&
                        playbackMode === 'ayah' &&
                        playingSurah === seg.s &&
                        playingAyah === seg.a;

                      if (seg.e === 1) {
                        return (
                          <span
                            key={`seg-${idx}-${sIdx}`}
                            className={`madinah-ayah-rosette ${isSelected || isThisPlaying ? 'active' : ''}`}
                            onClick={() => {
                              setSelectedVerse({ s: seg.s, a: seg.a });
                              markReadPosition(seg.s, seg.a, pageNum, pageData.j, true);
                            }}
                            title={`Surah ${seg.s}, Ayah ${seg.a}`}
                          >
                            ﴿{seg.t}﴾
                          </span>
                        );
                      }

                      return (
                        <span
                          key={`seg-${idx}-${sIdx}`}
                          className={`madinah-verse-span ${isSelected ? 'selected' : ''} ${isThisPlaying ? 'playing' : ''}`}
                          onClick={() => {
                            setSelectedVerse({ s: seg.s, a: seg.a });
                            markReadPosition(seg.s, seg.a, pageNum, pageData.j, true);
                          }}
                        >
                          {seg.t}{' '}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Running Printed Footer inside Mushaf Border */}
            <footer className="madinah-running-footer">
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                {isUr ? 'سوائپ کریں یا تیر کے بٹن سے صفحہ پلٹیں' : 'Swipe horizontally or use arrows to turn pages'}
              </span>
              <div className="madinah-page-medallion">
                <span className="font-arabic" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                  {toArabicIndicDigits(pageNum)}
                </span>
                <span style={{ opacity: 0.55 }}>|</span>
                <span style={{ fontSize: '0.76rem', fontWeight: 700 }}>{pageNum}</span>
              </div>
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                {pageData.vCount} {isUr ? 'آیات' : 'Ayahs'}
              </span>
            </footer>
          </div>
        </article>
      )}

      {/* SELECTED VERSE QUICK ACTION BAR */}
      {selectedVerse && pageData && (
        <div
          id="mushaf-selected-verse-bar"
          className="card-gold"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            padding: '10px 14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="ayah-badge">
              {meta?.surahs[selectedVerse.s - 1]?.englishName || `Surah ${selectedVerse.s}`} {selectedVerse.s}:{selectedVerse.a}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {isUr ? 'منتخب آیت' : 'Selected Verse on Page ' + pageNum}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              className="btn btn-sm btn-primary"
              onClick={() =>
                isPlaying &&
                playbackMode === 'ayah' &&
                playingSurah === selectedVerse.s &&
                playingAyah === selectedVerse.a
                  ? togglePlayPause()
                  : playAyah(selectedVerse.s, selectedVerse.a)
              }
            >
              {isPlaying &&
              playbackMode === 'ayah' &&
              playingSurah === selectedVerse.s &&
              playingAyah === selectedVerse.a ? (
                <Pause size={13} />
              ) : (
                <Play size={13} />
              )}
              <span>{isUr ? 'آیت سنیں' : 'Play Ayah'}</span>
            </button>
            <button
              className="btn btn-sm"
              onClick={() => handleToggleVerseBookmark(selectedVerse.s, selectedVerse.a)}
            >
              <Bookmark size={13} /> {isUr ? 'بک مارک' : 'Bookmark'}
            </button>
            <button
              className="btn btn-sm"
              onClick={() => {
                markReadPosition(selectedVerse.s, selectedVerse.a, pageNum, pageData.j, true);
                showToast(`Saved reading position: Page ${pageNum}, Ayah ${selectedVerse.s}:${selectedVerse.a}`);
              }}
            >
              <CheckCircle2 size={13} /> {isUr ? 'محفوظ کریں' : 'Mark Read'}
            </button>
            <button
              className="btn btn-sm"
              onClick={() => {
                updatePreferences({ mushafDisplayMode: 'arabic-urdu-tafsir' });
              }}
            >
              <FileText size={13} /> {isUr ? 'تفسیر دیکھیں' : 'Tafseer'}
            </button>
            <button
              className="btn btn-sm"
              onClick={() => handleSharePageVerse(selectedVerse.s, selectedVerse.a)}
            >
              <Share2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* SYNCED URDU TRANSLATION & TAFSEER PANEL (MODES 2 & 3 — NEVER DISTURBS 15-LINE ARABIC PAGE) */}
      {preferences.mushafDisplayMode !== 'arabic-only' && pageData && (
        <section
          id="mushaf-translation-panel"
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <h2 className="section-title">
                {preferences.mushafDisplayMode === 'arabic-urdu-tafsir'
                  ? isUr
                    ? `صفحہ ${pageNum} — اردو ترجمہ اور مستند تفسیر`
                    : `Page ${pageNum} — Urdu Translation & Authentic Tafseer`
                  : isUr
                  ? `صفحہ ${pageNum} — مستند اردو ترجمہ`
                  : `Page ${pageNum} — Authentic Urdu Translation`}
              </h2>
              <p className="section-subtitle">
                {activeTranslationInfo.nameEn}
                {preferences.mushafDisplayMode === 'arabic-urdu-tafsir' ? ` • ${activeTafsirInfo.nameEn}` : ''}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select
                className="select"
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
                value={preferences.translationEdition}
                onChange={(e) => updatePreferences({ translationEdition: e.target.value as TranslationEdition })}
                aria-label="Translation Edition"
              >
                {TRANSLATION_EDITIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {isUr ? t.nameUr : t.nameEn}
                  </option>
                ))}
              </select>

              {preferences.mushafDisplayMode === 'arabic-urdu-tafsir' && (
                <select
                  className="select"
                  style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
                  value={preferences.tafsirEdition}
                  onChange={(e) => updatePreferences({ tafsirEdition: e.target.value as TafsirEdition })}
                  aria-label="Tafseer Edition"
                >
                  {TAFSIR_EDITIONS.map((te) => (
                    <option key={te.id} value={te.id}>
                      {isUr ? te.nameUr : te.nameEn}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pageVerses.map(({ s, a }) => {
              const sMeta = meta?.surahs[s - 1];
              const refId = `${s}:${a}`;
              const trText = translationMap?.[String(s)]?.[a - 1] || '';
              const tafsirEntry = tafsirCache[`${preferences.tafsirEdition}:${s}`];
              const tafsirText = tafsirEntry?.ayahs?.[String(a)];
              const isSelected = selectedVerse?.s === s && selectedVerse?.a === a;

              return (
                <div
                  key={refId}
                  className={isSelected ? 'card-gold' : ''}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: isSelected ? undefined : '1px solid var(--border-subtle)',
                    background: isSelected ? undefined : 'var(--bg-surface-alt)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span className="ayah-badge">
                      {sMeta?.englishName || `Surah ${s}`} {refId}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-sm" onClick={() => playAyah(s, a)}>
                        <Play size={12} /> {isUr ? 'سنیں' : 'Play'}
                      </button>
                      <button className="btn btn-sm" onClick={() => handleToggleVerseBookmark(s, a)}>
                        <Bookmark size={12} />
                      </button>
                    </div>
                  </div>

                  <div
                    className={activeTranslationInfo.rtl ? 'font-urdu' : undefined}
                    style={{
                      fontSize: activeTranslationInfo.rtl ? `${preferences.urduFontSize}px` : '0.94rem',
                      textAlign: activeTranslationInfo.rtl ? 'right' : 'left',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {trText || 'Loading translation...'}
                  </div>

                  {preferences.mushafDisplayMode === 'arabic-urdu-tafsir' && (
                    <div className="tafsir-drawer-box" style={{ marginTop: 10 }}>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--emerald-700)', marginBottom: 4 }}>
                        {isUr ? 'تفسیر:' : 'Tafseer:'} {activeTafsirInfo.nameEn}
                      </div>
                      {tafsirLoading && !tafsirEntry ? (
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Loading Tafseer...</div>
                      ) : tafsirText ? (
                        <div
                          className={activeTafsirInfo.rtl ? 'font-urdu' : undefined}
                          style={{
                            fontSize: activeTafsirInfo.rtl ? '0.98rem' : '0.87rem',
                            textAlign: activeTafsirInfo.rtl ? 'right' : 'left',
                            whiteSpace: 'pre-line',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {tafsirText}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {tafsirEntry?.error ||
                            'Commentary for this verse is grouped with an adjacent verse in this Tafseer edition.'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
