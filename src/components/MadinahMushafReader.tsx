import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Languages,
  Layers,
  Menu,
  Moon,
  Pause,
  Play,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { JUZ_NAMES } from '../data/islamicContent';
import { SEVEN_MANZILS } from '../data/manzils';
import { getReciterById, VERIFIED_RECITERS } from '../data/reciters';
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
  ReaderPaperTheme,
  TafsirEdition,
  UrduTranslationEdition,
} from '../types';
import {
  MushafCornerOrnament,
  MushafOpeningBand,
  MushafSurahBanner,
} from './MushafOrnament';

interface Props {
  initialPage?: number;
  onPageChange?: (page: number) => void;
}

type DrawerSection = 'navigate' | 'translations' | 'display' | 'bookmarks';

export function MadinahMushafReader({ initialPage, onPageChange }: Props) {
  const {
    meta,
    preferences,
    updatePreferences,
    lastRead,
    readingGoal,
    markReadPosition,
    bookmarks,
    toggleBookmark,
    addLabeledBookmark,
    removeBookmark,
    setQuranViewMode,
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
    changeReciter,
    playbackRate,
    setPlaybackRate,
    repeatMode,
    setRepeatMode,
  } = useAudio();

  const isUr = preferences.language === 'ur';
  const [dataset, setDataset] = useState<Mushaf15LineDataset | null>(null);
  const [urduMap, setUrduMap] = useState<Record<string, string[]> | null>(null);
  const [englishMap, setEnglishMap] = useState<Record<string, string[]> | null>(null);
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

  // Full-screen immersive chrome visibility (tap Mushaf page to toggle distraction-free mode)
  const [chromeHidden, setChromeHidden] = useState(false);

  // Three-line Hamburger Reading Tools Drawer
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerSection>('navigate');
  const [surahSearch, setSurahSearch] = useState('');
  const [quickTranslateOpen, setQuickTranslateOpen] = useState(false);
  const [bookmarkLabelInput, setBookmarkLabelInput] = useState('');
  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false);

  // Tafseer cache
  const [tafsirCache, setTafsirCache] = useState<
    Record<string, { ayahs: Record<string, string>; source: string; error?: string }>
  >({});
  const [tafsirLoading, setTafsirLoading] = useState(false);

  // Touch swipe tracking
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Sync external initialPage updates (Continue Reading, Surah/Para Jump, Bookmark Jump)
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
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load 15-Line Madinah Mushaf dataset.'
        );
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const showUrdu = Boolean(preferences.showUrduTranslation);
  const showEnglish = Boolean(preferences.showEnglishTranslation);
  const showTafsir = Boolean(preferences.showTafsir);
  const urduEdition: UrduTranslationEdition = preferences.urduEdition || 'ur.jalandhry';

  // Load Urdu translation whenever Urdu toggle or verse-share needs it
  useEffect(() => {
    if (!showUrdu && !selectedVerse) return;
    let mounted = true;
    loadTranslation(urduEdition)
      .then((t) => {
        if (mounted) setUrduMap(t);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [showUrdu, urduEdition, selectedVerse]);

  // Load English Sahih International whenever English toggle is active
  useEffect(() => {
    if (!showEnglish && !selectedVerse) return;
    let mounted = true;
    loadTranslation('en.sahih')
      .then((t) => {
        if (mounted) setEnglishMap(t);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [showEnglish, selectedVerse]);

  const pageData = dataset?.pages[String(pageNum)] || null;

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

  // Auto-load Tafseer when Tafseer toggle is enabled
  useEffect(() => {
    if (!showTafsir || !pageData) return;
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
  }, [showTafsir, preferences.tafsirEdition, pageData, tafsirCache]);

  const goToPage = useCallback(
    (target: number, dir: 'next' | 'prev' | 'none' = 'none') => {
      const clamped = Math.max(1, Math.min(604, target));
      setTurnDir(dir);
      setPageNum(clamped);
      setPageInput(String(clamped));
      setSelectedVerse(null);
      setQuickTranslateOpen(false);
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
          true
        );
      } else if (meta?.pages[clamped - 1]) {
        const pm = meta.pages[clamped - 1];
        markReadPosition(pm.startSurah, pm.startAyah, clamped, pm.juz, true);
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [dataset, meta, markReadPosition, onPageChange]
  );

  // Keyboard navigation (RTL Arabic Mushaf: Left arrow -> Next Page, Right arrow -> Prev Page)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setToolsDrawerOpen(false);
        setQuickTranslateOpen(false);
        setBookmarkDialogOpen(false);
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

  const primarySurahNum = pageData?.surahs[0] || meta?.pages[pageNum - 1]?.startSurah || 1;
  const primarySurahMeta = meta?.surahs[primarySurahNum - 1];
  const currentJuz = pageData?.j || meta?.pages[pageNum - 1]?.juz || 1;
  const activeReciter = getReciterById(reciterId);
  const activeUrduInfo =
    TRANSLATION_EDITIONS.find((e) => e.id === urduEdition) || TRANSLATION_EDITIONS[0];
  const activeTafsirInfo =
    TAFSIR_EDITIONS.find((e) => e.id === preferences.tafsirEdition) || TAFSIR_EDITIONS[0];

  const handleSaveLabeledPageBookmark = (customLabel?: string) => {
    const surahNames = (pageData?.surahs || [primarySurahNum])
      .map((sn) => meta?.surahs[sn - 1]?.englishName || `Surah ${sn}`)
      .join(', ');
    const cleanLabel = customLabel?.trim();
    addLabeledBookmark({
      kind: 'position',
      surahNumber: primarySurahNum,
      ayahNumber: pageVerses[0]?.a || 1,
      refId: pageBookmarkRef,
      title: cleanLabel ? `${cleanLabel} — Page ${pageNum}` : `Mushaf Page ${pageNum} — ${surahNames}`,
      note: `${surahNames} • Para ${currentJuz} • Manzil ${pageData?.m || 1}`,
    });
    setBookmarkLabelInput('');
    setBookmarkDialogOpen(false);
    showToast(
      isUr
        ? `صفحہ ${pageNum} بک مارک میں محفوظ ہو گیا`
        : `Saved bookmark for Page ${pageNum}${cleanLabel ? ` ("${cleanLabel}")` : ''}.`
    );
  };

  const handleQuickTogglePageBookmark = () => {
    if (isPageBookmarked) {
      const existing = bookmarks.find((b) => b.kind === 'position' && b.refId === pageBookmarkRef);
      if (existing) removeBookmark(existing.id);
      showToast(isUr ? `صفحہ ${pageNum} بک مارک سے ہٹا دیا گیا` : `Removed bookmark for Page ${pageNum}`);
    } else {
      handleSaveLabeledPageBookmark();
    }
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
      note: `Mushaf Page ${pageNum} • Para ${currentJuz}`,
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
    const ur = urduMap?.[String(s)]?.[a - 1] || '';
    const en = englishMap?.[String(s)]?.[a - 1] || '';
    const text = `Holy Quran — ${sMeta?.englishName || `Surah ${s}`} (${s}:${a}), Mushaf Page ${pageNum}\n${
      ur ? `\n${ur}\n— ${activeUrduInfo.nameEn}\n` : ''
    }${en ? `\n${en}\n— Sahih International\n` : ''}\nShared via نورِ تلاوت | Noor-e-Tilawat`;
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

  const setTranslationPreset = (ur: boolean, en: boolean) => {
    const displayMode =
      ur && en
        ? 'arabic-urdu-en'
        : ur
        ? 'arabic-urdu'
        : en
        ? 'arabic-en'
        : 'arabic-only';
    updatePreferences({
      showUrduTranslation: ur,
      showEnglishTranslation: en,
      mushafDisplayMode: displayMode,
    });
  };

  const filteredSurahs = useMemo(() => {
    if (!meta) return [];
    const q = surahSearch.trim().toLowerCase();
    if (!q) return meta.surahs;
    return meta.surahs.filter(
      (s) =>
        String(s.number) === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(surahSearch.trim())
    );
  }, [meta, surahSearch]);

  const isOpeningDoubleFrame = pageNum === 1 || pageNum === 2;
  const zoom = preferences.mushafZoom || 1;
  const readerTheme: ReaderPaperTheme =
    preferences.theme === 'night'
      ? 'night-emerald'
      : preferences.readerTheme || 'mushaf-ivory';
  const brightness = Math.max(0.55, Math.min(1, preferences.readerBrightness ?? 1));
  const arabicLineHeight = preferences.arabicLineHeight || 2.15;
  const isCurrentSurahPlaying = isPlaying && playingSurah === primarySurahNum;
  const translationBadgeCount = (showUrdu ? 1 : 0) + (showEnglish ? 1 : 0);
  const readingPct = Math.round((pageNum / 604) * 100);

  // ================================================================
  // OPTICAL 15-LINE KFGQPC MADANI MUSHAF LAYOUT ENGINE
  // Measures actual rendered KFGQPC HAFS line widths in the DOM so every
  // 15-line Madani Mushaf line fits cleanly on one line across 360px,
  // 390px, 430px, and desktop viewports with compact natural word spacing.
  // ================================================================
  const linesBodyRef = useRef<HTMLDivElement | null>(null);
  const measureProbeRef = useRef<HTMLDivElement | null>(null);
  const [fontsReadyTick, setFontsReadyTick] = useState(0);
  const [viewportTick, setViewportTick] = useState(0);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsReadyTick((t) => t + 1);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = linesBodyRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setViewportTick((t) => t + 1));
    ro.observe(el);
    const onResize = () => setViewportTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [loading, pageNum]);

  interface WordToken {
    key: string;
    s: number;
    a: number;
    text: string;
    isEnd: boolean;
  }

  // Tokenize each verified KFGQPC line into intact connected Arabic words + ayah rosettes
  const tokenizedEntries = useMemo(() => {
    if (!pageData) return [];
    return pageData.lines.map((entry, idx) => {
      if (entry.type !== 'line') return { entry, idx, tokens: [] as WordToken[] };
      const tokens: WordToken[] = [];
      entry.segs.forEach((seg, sIdx) => {
        if (seg.e) {
          tokens.push({
            key: `${seg.s}:${seg.a}:end:${sIdx}`,
            s: seg.s,
            a: seg.a,
            text: seg.t || toArabicIndicDigits(seg.a),
            isEnd: true,
          });
        } else {
          const words = seg.t.trim().split(/\s+/).filter(Boolean);
          words.forEach((w, wIdx) => {
            tokens.push({
              key: `${seg.s}:${seg.a}:${sIdx}:${wIdx}`,
              s: seg.s,
              a: seg.a,
              text: w,
              isEnd: false,
            });
          });
        }
      });
      return { entry, idx, tokens };
    });
  }, [pageData]);

  const [mushafLayout, setMushafLayout] = useState<{
    pageFontSize: number;
    lineHeight: number;
    zoomWrap: boolean;
    lineStyles: Record<number, { mode: 'justify' | 'center'; fontScale: number }>;
  }>({
    pageFontSize: 19,
    lineHeight: 1.85,
    zoomWrap: false,
    lineStyles: {},
  });

  useLayoutEffect(() => {
    const bodyEl = linesBodyRef.current;
    const probeEl = measureProbeRef.current;
    if (!bodyEl || !probeEl || !pageData || tokenizedEntries.length === 0) return;

    const availW = Math.max(240, bodyEl.clientWidth - 6);
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const chromeH = chromeHidden ? 88 : 164;
    const availH = Math.max(420, vh - chromeH);

    let maxW24 = 0;
    const widths24: Record<number, number> = {};
    let scriptCount = 0;
    let surahBannerCount = 0;
    let bismillahCount = 0;

    for (const item of tokenizedEntries) {
      if (item.entry.type === 'surah_header') {
        surahBannerCount += 1;
        continue;
      }
      if (item.entry.type === 'bismillah') {
        bismillahCount += 1;
        continue;
      }
      scriptCount += 1;
      probeEl.textContent = item.tokens.map((t) => t.text).join(' ');
      const w24 = probeEl.getBoundingClientRect().width;
      widths24[item.idx] = w24;
      if (w24 > maxW24) maxW24 = w24;
    }

    if (maxW24 <= 0) return;

    const userScale = zoom * ((preferences.arabicFontSize || 28) / 28);
    const zoomWrap = userScale > 1.08;

    let baseSize: number;
    if (isOpeningDoubleFrame) {
      const cap = availW < 360 ? 22.5 : availW < 420 ? 24.5 : 30;
      baseSize = Math.min(24 * (availW / maxW24) * 0.88, cap);
    } else {
      const fitW = 24 * (availW / maxW24) * 0.965;
      const bannerH = surahBannerCount * (availW < 360 ? 34 : 38);
      const bismH = bismillahCount * 30;
      const scriptAvailH = Math.max(280, availH - bannerH - bismH);
      const fitH = scriptAvailH / Math.max(10, scriptCount) / 1.78;
      baseSize = Math.min(fitW, fitH, availW > 480 ? 28.5 : 23.5);
    }

    const finalFontSize = Number(
      Math.max(14.5, Math.min(44, baseSize * (zoomWrap ? userScale : Math.min(1.06, Math.max(0.84, userScale))))).toFixed(2)
    );

    const lineStyles: Record<number, { mode: 'justify' | 'center'; fontScale: number }> = {};
    for (const item of tokenizedEntries) {
      if (item.entry.type !== 'line') continue;
      const w24 = widths24[item.idx] || 0;
      const predW = w24 * (finalFontSize / 24);
      const fillRatio = predW / availW;
      const tokenCount = item.tokens.length;

      if (isOpeningDoubleFrame || fillRatio < 0.72 || tokenCount <= 3) {
        const safeScale = !zoomWrap && predW > availW * 0.98 ? Number(((availW * 0.97) / predW).toFixed(3)) : 1;
        lineStyles[item.idx] = { mode: 'center', fontScale: safeScale };
      } else {
        const safeScale = !zoomWrap && predW > availW * 0.985 ? Number(((availW * 0.975) / predW).toFixed(3)) : 1;
        lineStyles[item.idx] = { mode: 'justify', fontScale: safeScale };
      }
    }

    const computedLineHeight = zoomWrap
      ? arabicLineHeight
      : isOpeningDoubleFrame
      ? 2.08
      : Number(Math.max(1.68, Math.min(2.02, arabicLineHeight - 0.28)).toFixed(2));

    setMushafLayout({
      pageFontSize: finalFontSize,
      lineHeight: computedLineHeight,
      zoomWrap,
      lineStyles,
    });
  }, [
    pageData,
    tokenizedEntries,
    isOpeningDoubleFrame,
    zoom,
    preferences.arabicFontSize,
    arabicLineHeight,
    chromeHidden,
    fontsReadyTick,
    viewportTick,
  ]);

  return (
    <div
      id="madinah-mushaf-container"
      className={`immersive-mushaf-root theme-${readerTheme}`}
    >
      {/* Software Brightness Dimmer Overlay (non-blocking pointer-events: none) */}
      {brightness < 0.99 && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: `rgba(0, 0, 0, ${(1 - brightness).toFixed(2)})`,
            pointerEvents: 'none',
            zIndex: 45,
          }}
        />
      )}

      {/* MINIMAL FULL-SCREEN TOP HEADER */}
      <header
        id="mushaf-minimal-header"
        className={`mushaf-immersive-header ${chromeHidden ? 'is-hidden' : ''}`}
      >
        <button
          id="btn-mushaf-back"
          className="mushaf-hdr-btn"
          onClick={navigateBack}
          aria-label="Back"
          title="Back"
        >
          <ArrowLeft size={19} />
        </button>

        <button
          id="btn-mushaf-header-jump"
          className="mushaf-hdr-title"
          onClick={() => {
            setDrawerTab('navigate');
            setToolsDrawerOpen(true);
          }}
          title="Jump to Surah, Para, or Page"
        >
          <div className="mushaf-hdr-surah">
            <span className="font-mushaf" dir="rtl">
              {primarySurahMeta?.name || `سورة ${primarySurahNum}`}
            </span>
            <span className="mushaf-hdr-sep">•</span>
            <span>{primarySurahMeta?.englishName || `Surah ${primarySurahNum}`}</span>
          </div>
          <div className="mushaf-hdr-meta">
            <span>{isUr ? `پارہ ${currentJuz}` : `Para ${currentJuz}`}</span>
            <span>•</span>
            <span id="mushaf-page-indicator">
              {isUr ? `صفحہ ${pageNum} / ۶۰۴` : `Page ${pageNum} / 604`}
            </span>
          </div>
        </button>

        <button
          id="btn-mushaf-menu"
          className="mushaf-hdr-btn"
          onClick={() => setToolsDrawerOpen(true)}
          aria-label="Open Quran reading tools and navigation menu"
          title="Menu & Reading Tools"
        >
          <Menu size={20} />
        </button>
      </header>

      {/* FULL-SCREEN MUSHAF READING STAGE */}
      <div
        className={`mushaf-immersive-stage ${chromeHidden ? 'chrome-hidden' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {loading ? (
          <div className="mushaf-loading-box">
            <div className="font-quran-ui" style={{ fontSize: '1.6rem', color: 'var(--gold-500)' }}>
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </div>
            <div style={{ fontSize: '0.86rem', opacity: 0.8 }}>
              {isUr ? '۱۵ سطری مدنی مصحف لوڈ ہو رہا ہے...' : 'Opening 15-Line Madani Mushaf...'}
            </div>
          </div>
        ) : loadError || !pageData ? (
          <div className="card" style={{ margin: 16, textAlign: 'center', padding: 28 }}>
            <div style={{ fontWeight: 700, color: 'var(--danger)' }}>
              {loadError || `Unable to render Mushaf page ${pageNum}.`}
            </div>
            <button
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={() => goToPage(1)}
            >
              Return to Page 1
            </button>
          </div>
        ) : (
          <div className="mushaf-stage-inner">
            {/* AUTHENTIC PRINTED ORNAMENTAL MADANI MUSHAF PAGE */}
            <article
              id="mushaf-page-frame"
              key={pageNum}
              className={`mushaf-book-frame mushaf-paper-${readerTheme} ${
                isOpeningDoubleFrame ? 'is-opening-frontispiece' : ''
              } ${
                turnDir === 'next'
                  ? 'mushaf-turn-next'
                  : turnDir === 'prev'
                  ? 'mushaf-turn-prev'
                  : ''
              }`}
              onClick={(e) => {
                // Toggle distraction-free full-screen mode when tapping open page space
                if ((e.target as HTMLElement).closest('button, .mushaf-word, a')) return;
                setChromeHidden((h) => !h);
                setQuickTranslateOpen(false);
              }}
            >
              {/* Offscreen KFGQPC measurement probe (matches exact font shaping) */}
              <div
                ref={measureProbeRef}
                className="mushaf-measure-probe font-mushaf"
                dir="rtl"
                lang="ar"
                aria-hidden="true"
              />

              {/* Delicate Traditional Islamic Tazhib Inner Frame + Four Corner Rosettes */}
              <div className="mushaf-ornamental-inner">
                <MushafCornerOrnament position="tl" />
                <MushafCornerOrnament position="tr" />
                <MushafCornerOrnament position="bl" />
                <MushafCornerOrnament position="br" />

                {/* Traditional Printed Madani Top Margin Header */}
                <div className="mushaf-page-header" dir="rtl">
                  <div className="mushaf-hdr-pill">
                    <span className="font-ar-num">الجزء {toArabicIndicDigits(pageData.j)}</span>
                  </div>

                  <div className="mushaf-running-surah-title font-mushaf">
                    {pageData.surahs
                      .map((sn) => meta?.surahs[sn - 1]?.name || `سورة ${sn}`)
                      .join(' • ')}
                  </div>

                  <div className="mushaf-hdr-pill">
                    <span>
                      {isUr
                        ? `م${toArabicIndicDigits(pageData.m)} • ر${toArabicIndicDigits(pageData.r)}`
                        : `M${pageData.m} • R${pageData.r}`}
                    </span>
                  </div>
                </div>

                {/* Illuminated Opening Frontispiece Top Band (Pages 1 & 2) */}
                {isOpeningDoubleFrame && <MushafOpeningBand placement="top" />}

                {/* AUTHENTIC 15-LINE KFGQPC MADANI SCRIPT BODY */}
                <div
                  ref={linesBodyRef}
                  className="mushaf-lines-body font-mushaf"
                  dir="rtl"
                  lang="ar"
                  style={{
                    fontSize: `${mushafLayout.pageFontSize}px`,
                    lineHeight: mushafLayout.lineHeight,
                  }}
                >
                  {tokenizedEntries.map(({ entry, idx, tokens }) => {
                    if (entry.type === 'surah_header') {
                      const sMeta = meta?.surahs[entry.s - 1];
                      return (
                        <MushafSurahBanner
                          key={`sh-${entry.s}-${idx}`}
                          surahNameAr={sMeta?.name || `سورة ${entry.s}`}
                          revelationAr={sMeta?.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
                          ayahCountAr={toArabicIndicDigits(sMeta?.ayahCount || 0)}
                        />
                      );
                    }

                    if (entry.type === 'bismillah') {
                      return (
                        <div key={`bsm-${entry.s}-${idx}`} className="mushaf-bismillah-line font-mushaf">
                          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                        </div>
                      );
                    }

                    const lStyle = mushafLayout.lineStyles[idx] || {
                      mode: isOpeningDoubleFrame ? 'center' : 'justify',
                      fontScale: 1,
                    };
                    const lineClass = mushafLayout.zoomWrap
                      ? 'mushaf-script-line line-zoom-wrap'
                      : `mushaf-script-line ${lStyle.mode === 'center' ? 'line-center' : 'line-justify'}`;

                    return (
                      <div
                        key={`ln-${entry.n}-${idx}`}
                        className={lineClass}
                        data-line-number={entry.n}
                        style={
                          !mushafLayout.zoomWrap && lStyle.fontScale < 0.999
                            ? { fontSize: `${(mushafLayout.pageFontSize * lStyle.fontScale).toFixed(2)}px` }
                            : undefined
                        }
                      >
                        {tokens.map((tok) => {
                          const isSelected =
                            selectedVerse?.s === tok.s && selectedVerse?.a === tok.a;
                          const isCurrentlyPlaying =
                            isPlaying &&
                            playingSurah === tok.s &&
                            (playbackMode === 'surah' || playingAyah === tok.a);
                          const isBookmarkedVerse =
                            tok.isEnd &&
                            bookmarks.some(
                              (b) => b.kind === 'ayah' && b.refId === `${tok.s}:${tok.a}`
                            );

                          return (
                            <span
                              key={tok.key}
                              className={`mushaf-word ${
                                tok.isEnd ? 'is-ayah-rosette' : ''
                              } ${isSelected ? 'is-selected' : ''} ${
                                isCurrentlyPlaying ? 'is-playing' : ''
                              } ${isBookmarkedVerse ? 'is-bookmarked' : ''}`}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedVerse(
                                  isSelected ? null : { s: tok.s, a: tok.a }
                                );
                                markReadPosition(tok.s, tok.a, pageNum, pageData.j, true);
                              }}
                              title={`${meta?.surahs[tok.s - 1]?.englishName || `Surah ${tok.s}`} ${tok.s}:${tok.a}`}
                            >
                              {tok.text}
                            </span>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Illuminated Opening Frontispiece Bottom Band (Pages 1 & 2) */}
                {isOpeningDoubleFrame && <MushafOpeningBand placement="bottom" />}

                {/* Discreet Traditional Page-Number Medallion Footer */}
                <div className="mushaf-page-footer">
                  <span className="mushaf-footer-meta">
                    {isUr ? `پارہ ${toArabicIndicDigits(pageData.j)}` : `Para ${pageData.j}`}
                  </span>
                  <span className="mushaf-page-medallion">
                    <span className="font-ar-num">{toArabicIndicDigits(pageData.p)}</span>
                    <span style={{ fontSize: '0.64rem', opacity: 0.78 }}>/ {pageData.p}</span>
                  </span>
                  <span className="mushaf-footer-meta align-end">
                    {isUr ? `آیات ${toArabicIndicDigits(pageData.vCount)}` : `${pageData.vCount} Ayahs`}
                  </span>
                </div>
              </div>
            </article>

            {/* FLOATING SELECTED VERSE QUICK ACTION BAR */}
            {selectedVerse && (
              <div
                id="mushaf-selected-verse-bar"
                className="card"
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  borderColor: 'rgba(212,175,55,0.55)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <strong style={{ fontSize: '0.84rem' }}>
                    {meta?.surahs[selectedVerse.s - 1]?.englishName || `Surah ${selectedVerse.s}`} —{' '}
                    {selectedVerse.s}:{selectedVerse.a}
                  </strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => {
                        if (
                          isPlaying &&
                          playbackMode === 'ayah' &&
                          playingSurah === selectedVerse.s &&
                          playingAyah === selectedVerse.a
                        ) {
                          togglePlayPause();
                        } else {
                          playAyah(selectedVerse.s, selectedVerse.a);
                        }
                      }}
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
                      <Bookmark size={13} />
                      <span>{isUr ? 'بک مارک' : 'Bookmark'}</span>
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => handleSharePageVerse(selectedVerse.s, selectedVerse.a)}
                    >
                      <Share2 size={13} />
                      <span>{isUr ? 'شیئر' : 'Share'}</span>
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      onClick={() => setSelectedVerse(null)}
                      aria-label="Close verse actions"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                {urduMap?.[String(selectedVerse.s)]?.[selectedVerse.a - 1] && (
                  <p
                    className="font-urdu"
                    dir="rtl"
                    style={{
                      margin: '8px 0 0',
                      fontSize: '0.96rem',
                      lineHeight: 2.05,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {urduMap[String(selectedVerse.s)][selectedVerse.a - 1]}
                  </p>
                )}
                {englishMap?.[String(selectedVerse.s)]?.[selectedVerse.a - 1] && (
                  <p
                    dir="ltr"
                    style={{
                      margin: '6px 0 0',
                      fontSize: '0.84rem',
                      lineHeight: 1.6,
                      color: 'var(--text-muted)',
                    }}
                  >
                    {englishMap[String(selectedVerse.s)][selectedVerse.a - 1]}
                  </p>
                )}
              </div>
            )}

            {/* ALIGNED AYAH-BY-AYAH TRANSLATION & TAFSEER SECTION (when Urdu, English, or Tafseer toggled ON) */}
            {(showUrdu || showEnglish || showTafsir) && (
              <section
                id="mushaf-translation-panel"
                className="card"
                style={{
                  marginTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: '14px 14px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {showUrdu && showEnglish
                        ? isUr
                          ? `اردو اور انگریزی ترجمہ — صفحہ ${pageNum}`
                          : `Urdu & English Translations — Page ${pageNum}`
                        : showUrdu
                        ? isUr
                          ? `اردو ترجمہ — صفحہ ${pageNum}`
                          : `Urdu Translation — Page ${pageNum}`
                        : showEnglish
                        ? isUr
                          ? `انگریزی ترجمہ — صفحہ ${pageNum}`
                          : `English Translation — Page ${pageNum}`
                        : `Tafseer — Page ${pageNum}`}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {showUrdu ? activeUrduInfo.nameEn : ''}
                      {showUrdu && showEnglish ? ' • ' : ''}
                      {showEnglish ? 'Sahih International (English)' : ''}
                      {showTafsir ? ` • ${activeTafsirInfo.nameEn}` : ''}
                    </div>
                  </div>
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      setDrawerTab('translations');
                      setToolsDrawerOpen(true);
                    }}
                  >
                    <Languages size={13} />
                    <span>{isUr ? 'ترجمہ تبدیل' : 'Editions'}</span>
                  </button>
                </div>

                {showTafsir && tafsirLoading && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {isUr ? 'تفسیر لوڈ ہو رہی ہے...' : 'Loading Tafseer for this page...'}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {pageVerses.map(({ s, a }) => {
                    const sMeta = meta?.surahs[s - 1];
                    const urText = urduMap?.[String(s)]?.[a - 1] || '';
                    const enText = englishMap?.[String(s)]?.[a - 1] || '';
                    const tafsirBucket = tafsirCache[`${preferences.tafsirEdition}:${s}`];
                    const tafsirText = tafsirBucket?.ayahs[String(a)];

                    return (
                      <div
                        key={`tr-${s}:${a}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 12,
                          background: 'var(--bg-soft)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 6,
                          }}
                        >
                          <span className="pill gold" style={{ fontSize: '0.7rem' }}>
                            {sMeta?.englishName || `Surah ${s}`} {s}:{a}
                          </span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              className="icon-btn"
                              style={{ width: 28, height: 28 }}
                              onClick={() => playAyah(s, a)}
                              title={`Listen to ${s}:${a}`}
                              aria-label={`Listen to ${s}:${a}`}
                            >
                              <Volume2 size={13} />
                            </button>
                            <button
                              className="icon-btn"
                              style={{ width: 28, height: 28 }}
                              onClick={() => handleToggleVerseBookmark(s, a)}
                              title={`Bookmark ${s}:${a}`}
                              aria-label={`Bookmark ${s}:${a}`}
                            >
                              <Bookmark size={13} />
                            </button>
                          </div>
                        </div>

                        {showUrdu && (
                          <p
                            className="font-urdu"
                            dir="rtl"
                            style={{
                              margin: 0,
                              fontSize: `${preferences.urduFontSize}px`,
                              lineHeight: 2.1,
                              color: 'var(--text-primary)',
                            }}
                          >
                            {urText || 'اردو ترجمہ لوڈ ہو رہا ہے...'}
                          </p>
                        )}

                        {showEnglish && (
                          <p
                            dir="ltr"
                            style={{
                              margin: showUrdu ? '8px 0 0' : 0,
                              paddingTop: showUrdu ? 8 : 0,
                              borderTop: showUrdu ? '1px dashed var(--border-subtle)' : 'none',
                              fontSize: '0.9rem',
                              lineHeight: 1.65,
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {enText || 'Loading English translation...'}
                          </p>
                        )}

                        {showTafsir && (
                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 8,
                              borderTop: '1px dashed var(--border-subtle)',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: '0.73rem',
                                fontWeight: 700,
                                color: 'var(--gold-600)',
                                marginBottom: 4,
                              }}
                            >
                              <FileText size={12} />
                              <span>{activeTafsirInfo.nameEn}</span>
                            </div>
                            {tafsirBucket?.error ? (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {tafsirBucket.error}
                              </div>
                            ) : tafsirText ? (
                              <p
                                className={activeTafsirInfo.rtl ? 'font-urdu' : ''}
                                dir={activeTafsirInfo.rtl ? 'rtl' : 'ltr'}
                                style={{
                                  margin: 0,
                                  fontSize: activeTafsirInfo.rtl ? '0.94rem' : '0.84rem',
                                  lineHeight: activeTafsirInfo.rtl ? 2.05 : 1.65,
                                  color: 'var(--text-secondary)',
                                  whiteSpace: 'pre-line',
                                }}
                              >
                                {tafsirText}
                              </p>
                            ) : (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {isUr ? 'تفسیر دستیاب نہیں یا لوڈ ہو رہی ہے۔' : 'Tafseer note unavailable for this ayah.'}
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
        )}
      </div>

      {/* QUICK TRANSLATION POPOVER ABOVE BOTTOM BAR */}
      {quickTranslateOpen && !chromeHidden && (
        <div
          id="mushaf-quick-translate-popover"
          className="mushaf-quick-popover"
          role="dialog"
          aria-label="Translation Options"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.84rem' }}>
              {isUr ? 'ترجمہ اور تفسیر' : 'Translations & Tafseer'}
            </strong>
            <button
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              onClick={() => setQuickTranslateOpen(false)}
              aria-label="Close translation options"
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              id="btn-tr-arabic-only"
              className={`btn btn-sm ${!showUrdu && !showEnglish ? 'btn-primary' : ''}`}
              onClick={() => setTranslationPreset(false, false)}
            >
              {isUr ? 'صرف عربی' : 'Arabic Only'}
            </button>
            <button
              id="btn-tr-arabic-urdu"
              className={`btn btn-sm ${showUrdu && !showEnglish ? 'btn-primary' : ''}`}
              onClick={() => setTranslationPreset(true, false)}
            >
              {isUr ? 'عربی + اردو' : 'Arabic + Urdu'}
            </button>
            <button
              id="btn-tr-arabic-en"
              className={`btn btn-sm ${!showUrdu && showEnglish ? 'btn-primary' : ''}`}
              onClick={() => setTranslationPreset(false, true)}
            >
              {isUr ? 'عربی + انگریزی' : 'Arabic + English'}
            </button>
            <button
              id="btn-tr-arabic-urdu-en"
              className={`btn btn-sm ${showUrdu && showEnglish ? 'btn-primary' : ''}`}
              onClick={() => setTranslationPreset(true, true)}
            >
              {isUr ? 'عربی + اردو + EN' : 'Arabic + UR + EN'}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', cursor: 'pointer' }}>
              <input
                id="toggle-urdu-tr"
                type="checkbox"
                checked={showUrdu}
                onChange={(e) => setTranslationPreset(e.target.checked, showEnglish)}
              />
              <span>{isUr ? 'اردو ترجمہ' : 'Urdu'}</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', cursor: 'pointer' }}>
              <input
                id="toggle-english-tr"
                type="checkbox"
                checked={showEnglish}
                onChange={(e) => setTranslationPreset(showUrdu, e.target.checked)}
              />
              <span>{isUr ? 'انگریزی ترجمہ' : 'English'}</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', cursor: 'pointer' }}>
              <input
                id="toggle-tafsir-tr"
                type="checkbox"
                checked={showTafsir}
                onChange={(e) => updatePreferences({ showTafsir: e.target.checked })}
              />
              <span>{isUr ? 'تفسیر' : 'Tafseer'}</span>
            </label>
          </div>
        </div>
      )}

      {/* CUSTOM BOOKMARK LABEL DIALOG */}
      {bookmarkDialogOpen && (
        <div
          className="mushaf-quick-popover"
          id="mushaf-bookmark-dialog"
          role="dialog"
          aria-label="Save Labeled Bookmark"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.84rem' }}>
              {isUr ? `صفحہ ${pageNum} بک مارک کریں` : `Bookmark Page ${pageNum}`}
            </strong>
            <button
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              onClick={() => setBookmarkDialogOpen(false)}
              aria-label="Close bookmark dialog"
            >
              <X size={14} />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveLabeledPageBookmark(bookmarkLabelInput);
            }}
            style={{ display: 'flex', gap: 6 }}
          >
            <input
              id="input-bookmark-label"
              className="input"
              style={{ padding: '7px 10px', fontSize: '0.82rem' }}
              placeholder={isUr ? 'اختیاری لیبل (مثلاً: رمضان ختم)' : 'Optional label (e.g. Ramadan Khatam)'}
              value={bookmarkLabelInput}
              onChange={(e) => setBookmarkLabelInput(e.target.value)}
            />
            <button id="btn-confirm-bookmark" type="submit" className="btn btn-sm btn-primary">
              <Check size={14} /> {isUr ? 'محفوظ' : 'Save'}
            </button>
          </form>
        </div>
      )}

      {/* COMPACT BOTTOM READING TOOLBAR */}
      <footer
        id="mushaf-bottom-toolbar"
        className={`mushaf-immersive-toolbar ${chromeHidden ? 'is-hidden' : ''}`}
      >
        <button
          id="btn-mushaf-prev"
          className="mushaf-tb-btn"
          disabled={pageNum <= 1}
          onClick={() => goToPage(pageNum - 1, 'prev')}
          aria-label="Previous Mushaf Page"
        >
          <ChevronRight size={18} />
          <span>{isUr ? 'پچھلا' : 'Prev'}</span>
        </button>

        <button
          id="btn-mushaf-bookmark-page"
          className={`mushaf-tb-btn ${isPageBookmarked ? 'is-active' : ''}`}
          onClick={handleQuickTogglePageBookmark}
          onContextMenu={(e) => {
            e.preventDefault();
            setBookmarkDialogOpen(true);
          }}
          aria-label="Bookmark this page"
        >
          <Bookmark size={17} fill={isPageBookmarked ? 'currentColor' : 'none'} />
          <span>{isPageBookmarked ? (isUr ? 'محفوظ' : 'Saved') : isUr ? 'بک مارک' : 'Bookmark'}</span>
        </button>

        <button
          id="btn-mushaf-play-page"
          className={`mushaf-tb-btn ${isCurrentSurahPlaying ? 'is-active' : ''}`}
          onClick={() => {
            if (isCurrentSurahPlaying) {
              togglePlayPause();
            } else {
              playSurah(primarySurahNum);
            }
          }}
          aria-label="Listen to Quran recitation"
        >
          {isCurrentSurahPlaying ? <Pause size={17} /> : <Volume2 size={17} />}
          <span>{isCurrentSurahPlaying ? (isUr ? 'وقفہ' : 'Pause') : isUr ? 'تلاوت' : 'Listen'}</span>
        </button>

        <button
          id="btn-mushaf-translate"
          className={`mushaf-tb-btn ${translationBadgeCount > 0 || showTafsir ? 'is-active' : ''}`}
          onClick={() => {
            setBookmarkDialogOpen(false);
            setQuickTranslateOpen((o) => !o);
          }}
          aria-label="Translation settings"
        >
          <Languages size={17} />
          <span>
            {showUrdu && showEnglish
              ? 'UR+EN'
              : showUrdu
              ? isUr
                ? 'اردو'
                : 'Urdu'
              : showEnglish
              ? 'EN'
              : isUr
              ? 'ترجمہ'
              : 'Translate'}
          </span>
        </button>

        <button
          id="btn-mushaf-next"
          className="mushaf-tb-btn"
          disabled={pageNum >= 604}
          onClick={() => goToPage(pageNum + 1, 'next')}
          aria-label="Next Mushaf Page"
        >
          <ChevronLeft size={18} />
          <span>{isUr ? 'اگلا' : 'Next'}</span>
        </button>
      </footer>

      {/* FLOATING RESTORE CHROME CHIP WHEN IN PURE IMMERSIVE MODE */}
      {chromeHidden && (
        <button
          id="btn-mushaf-exit-immersive"
          className="mushaf-restore-chip"
          onClick={() => setChromeHidden(false)}
          aria-label="Show reading controls"
        >
          <Eye size={13} />
          <span>{isUr ? 'مینیو' : 'Menu'}</span>
        </button>
      )}

      {/* THREE-LINE HAMBURGER READING TOOLS & NAVIGATION DRAWER */}
      {toolsDrawerOpen && (
        <>
          <div
            className="mushaf-drawer-backdrop"
            onClick={() => setToolsDrawerOpen(false)}
          />
          <aside
            id="mushaf-tools-drawer"
            className="mushaf-tools-drawer"
            role="dialog"
            aria-label="Quran Navigation & Reading Tools"
          >
            <div className="mushaf-drawer-head">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#f6dfa0' }}>
                  {isUr ? 'قرآن مینیو اور ترتیبات' : 'Quran Menu & Reading Tools'}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(247,241,226,0.72)' }}>
                  {primarySurahMeta?.englishName || `Surah ${primarySurahNum}`} • Para {currentJuz} • Page {pageNum}/604
                </div>
              </div>
              <button
                id="btn-close-mushaf-drawer"
                className="icon-btn"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(212,175,55,0.3)' }}
                onClick={() => setToolsDrawerOpen(false)}
                aria-label="Close Quran menu"
              >
                <X size={18} />
              </button>
            </div>

            {/* 4 Clean Drawer Tabs */}
            <div className="mushaf-drawer-tabs">
              {(
                [
                  { id: 'navigate', en: 'Navigate', ur: 'فہرست', icon: <BookOpen size={14} /> },
                  { id: 'translations', en: 'Translate', ur: 'ترجمہ', icon: <Languages size={14} /> },
                  { id: 'display', en: 'Display', ur: 'فونٹ', icon: <SlidersHorizontal size={14} /> },
                  { id: 'bookmarks', en: 'Saved & Audio', ur: 'محفوظ', icon: <Bookmark size={14} /> },
                ] as Array<{ id: DrawerSection; en: string; ur: string; icon: React.ReactNode }>
              ).map((t) => (
                <button
                  key={t.id}
                  id={`mushaf-drawer-tab-${t.id}`}
                  className={`mushaf-drawer-tab ${drawerTab === t.id ? 'active' : ''}`}
                  onClick={() => setDrawerTab(t.id)}
                >
                  {t.icon}
                  <span>{isUr ? t.ur : t.en}</span>
                </button>
              ))}
            </div>

            <div className="mushaf-drawer-body">
              {/* TAB 1: SURAH / PARA / PAGE / MANZIL / LAST READ NAVIGATION */}
              {drawerTab === 'navigate' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Quick Last Read & Reading Progress Card */}
                  <div className="mushaf-drawer-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f3d782' }}>
                        {isUr ? 'تلاوت کی پیش رفت' : 'Reading Progress'}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.8)' }}>
                        {readingPct}% • {readingGoal.todayAyahsRead}/{readingGoal.dailyAyahTarget} {isUr ? 'آیات آج' : 'ayahs today'}
                      </span>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                      <div style={{ width: `${readingPct}%`, height: '100%', background: 'linear-gradient(90deg, #d4af37, #f5df96)' }} />
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-sm btn-gold"
                        onClick={() => {
                          goToPage(lastRead.page || 1);
                          setToolsDrawerOpen(false);
                        }}
                      >
                        <BookOpen size={13} />
                        <span>
                          {isUr
                            ? `آخری تلاوت (صفحہ ${lastRead.page})`
                            : `Last Read (Page ${lastRead.page})`}
                        </span>
                      </button>
                      <button
                        className="btn btn-sm"
                        style={{ background: 'rgba(255,255,255,0.1)', color: '#faf6ec', borderColor: 'rgba(212,175,55,0.3)' }}
                        onClick={() => {
                          setToolsDrawerOpen(false);
                          setQuranViewMode('reader');
                        }}
                      >
                        <Layers size={13} />
                        <span>{isUr ? 'آیت وار موڈ' : 'Verse-by-Verse Mode'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Jump to Exact Page (1-604) */}
                  <form
                    className="mushaf-drawer-card"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsed = Number(pageInput);
                      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604) {
                        goToPage(parsed, parsed > pageNum ? 'next' : 'prev');
                        setToolsDrawerOpen(false);
                      }
                    }}
                  >
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 6, color: '#f3d782' }}>
                      {isUr ? 'صفحہ نمبر پر جائیں (۱ تا ۶۰۴)' : 'Jump to Page (1 – 604)'}
                    </label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        id="input-mushaf-page"
                        type="number"
                        min={1}
                        max={604}
                        className="input"
                        style={{ background: 'rgba(0,0,0,0.28)', color: '#fff', borderColor: 'rgba(212,175,55,0.3)' }}
                        value={pageInput}
                        onChange={(e) => setPageInput(e.target.value)}
                      />
                      <button id="btn-mushaf-go-page" type="submit" className="btn btn-sm btn-gold">
                        {isUr ? 'جائیں' : 'Go'}
                      </button>
                    </div>
                  </form>

                  {/* Jump to Para / Juz (30) */}
                  <div className="mushaf-drawer-card">
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 6, color: '#f3d782' }}>
                      {isUr ? 'پارہ منتخب کریں (۳۰ پارے)' : 'Jump to Para / Juz (30)'}
                    </label>
                    <select
                      id="select-mushaf-juz"
                      className="select"
                      style={{ background: 'rgba(0,0,0,0.35)', color: '#fff', borderColor: 'rgba(212,175,55,0.3)' }}
                      value={currentJuz}
                      onChange={(e) => {
                        const j = Number(e.target.value);
                        const jm = meta?.juzs[j - 1];
                        if (jm) {
                          goToPage(jm.startPage, jm.startPage > pageNum ? 'next' : 'prev');
                          setToolsDrawerOpen(false);
                        }
                      }}
                    >
                      {(meta?.juzs || []).map((j) => (
                        <option key={j.juz} value={j.juz} style={{ background: '#052720', color: '#fff' }}>
                          Para {j.juz} — {JUZ_NAMES[j.juz - 1]?.en || ''} (p.{j.startPage})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Jump to Manzil (7) */}
                  <div className="mushaf-drawer-card">
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 6, color: '#f3d782' }}>
                      {isUr ? 'منزل منتخب کریں (۷ منازل)' : 'Jump to Manzil (7)'}
                    </label>
                    <select
                      id="select-mushaf-manzil"
                      className="select"
                      style={{ background: 'rgba(0,0,0,0.35)', color: '#fff', borderColor: 'rgba(212,175,55,0.3)' }}
                      value={pageData?.m || 1}
                      onChange={(e) => {
                        const mNum = Number(e.target.value);
                        const mDef = SEVEN_MANZILS[mNum - 1];
                        const startSurahMeta = mDef ? meta?.surahs[mDef.startSurah - 1] : null;
                        if (startSurahMeta) {
                          goToPage(startSurahMeta.startPage, startSurahMeta.startPage > pageNum ? 'next' : 'prev');
                          setToolsDrawerOpen(false);
                        }
                      }}
                    >
                      {SEVEN_MANZILS.map((m) => (
                        <option key={m.manzil} value={m.manzil} style={{ background: '#052720', color: '#fff' }}>
                          {m.titleEn} — {m.surahRangeEn} ({m.weeklyDayEn})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Searchable 114 Surah List */}
                  <div className="mushaf-drawer-card">
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 6, color: '#f3d782' }}>
                      {isUr ? 'سورت منتخب کریں (۱۱۴ سورتیں)' : 'Surah Index (All 114 Surahs)'}
                    </label>
                    <div style={{ position: 'relative', marginBottom: 8 }}>
                      <Search
                        size={14}
                        style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', opacity: 0.65 }}
                      />
                      <input
                        id="input-drawer-surah-search"
                        className="input"
                        style={{
                          paddingLeft: 32,
                          background: 'rgba(0,0,0,0.28)',
                          color: '#fff',
                          borderColor: 'rgba(212,175,55,0.28)',
                          fontSize: '0.82rem',
                        }}
                        placeholder={isUr ? 'سورت تلاش کریں...' : 'Search Surah name or number...'}
                        value={surahSearch}
                        onChange={(e) => setSurahSearch(e.target.value)}
                      />
                    </div>
                    <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {filteredSurahs.map((s) => (
                        <button
                          key={s.number}
                          className={`mushaf-drawer-list-item ${s.number === primarySurahNum ? 'active' : ''}`}
                          onClick={() => {
                            goToPage(s.startPage, s.startPage > pageNum ? 'next' : 'prev');
                            setToolsDrawerOpen(false);
                          }}
                        >
                          <div style={{ textAlign: 'left' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                              {s.number}. {s.englishName}
                            </div>
                            <div style={{ fontSize: '0.7rem', opacity: 0.72 }}>
                              {s.ayahCount} Ayahs • p.{s.startPage}
                            </div>
                          </div>
                          <span className="font-quran-ui" dir="rtl" style={{ fontSize: '1.05rem', color: '#f3d782' }}>
                            {s.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TRANSLATIONS (ARABIC / URDU / ENGLISH / TAFSEER) */}
              {drawerTab === 'translations' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="mushaf-drawer-card">
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f3d782', marginBottom: 8 }}>
                      {isUr ? 'ترجمہ موڈ منتخب کریں' : 'Translation Mode'}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <button
                        className={`btn btn-sm ${!showUrdu && !showEnglish ? 'btn-gold' : ''}`}
                        onClick={() => setTranslationPreset(false, false)}
                      >
                        {isUr ? 'صرف عربی' : 'Arabic Only'}
                      </button>
                      <button
                        className={`btn btn-sm ${showUrdu && !showEnglish ? 'btn-gold' : ''}`}
                        onClick={() => setTranslationPreset(true, false)}
                      >
                        {isUr ? 'عربی + اردو' : 'Arabic + Urdu'}
                      </button>
                      <button
                        className={`btn btn-sm ${!showUrdu && showEnglish ? 'btn-gold' : ''}`}
                        onClick={() => setTranslationPreset(false, true)}
                      >
                        {isUr ? 'عربی + انگریزی' : 'Arabic + English'}
                      </button>
                      <button
                        className={`btn btn-sm ${showUrdu && showEnglish ? 'btn-gold' : ''}`}
                        onClick={() => setTranslationPreset(true, true)}
                      >
                        {isUr ? 'عربی + اردو + EN' : 'Arabic + UR + EN'}
                      </button>
                    </div>
                  </div>

                  {/* Independent Toggles */}
                  <div className="mushaf-drawer-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                        {isUr ? 'اردو ترجمہ دکھائیں' : 'Show Urdu Translation'}
                      </span>
                      <input
                        type="checkbox"
                        checked={showUrdu}
                        onChange={(e) => setTranslationPreset(e.target.checked, showEnglish)}
                      />
                    </label>
                    <select
                      className="select"
                      style={{ background: 'rgba(0,0,0,0.35)', color: '#fff', borderColor: 'rgba(212,175,55,0.3)' }}
                      value={urduEdition}
                      onChange={(e) =>
                        updatePreferences({
                          urduEdition: e.target.value as UrduTranslationEdition,
                          translationEdition: e.target.value as UrduTranslationEdition,
                        })
                      }
                    >
                      {TRANSLATION_EDITIONS.filter((ed) => ed.id.startsWith('ur.')).map((ed) => (
                        <option key={ed.id} value={ed.id} style={{ background: '#052720', color: '#fff' }}>
                          {isUr ? ed.nameUr : ed.nameEn}
                        </option>
                      ))}
                    </select>

                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginTop: 6 }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                        {isUr ? 'انگریزی ترجمہ (صحیح انٹرنیشنل)' : 'Show English (Sahih International)'}
                      </span>
                      <input
                        type="checkbox"
                        checked={showEnglish}
                        onChange={(e) => setTranslationPreset(showUrdu, e.target.checked)}
                      />
                    </label>

                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginTop: 6 }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                        {isUr ? 'تفسیر دکھائیں' : 'Show Tafseer Commentary'}
                      </span>
                      <input
                        type="checkbox"
                        checked={showTafsir}
                        onChange={(e) => updatePreferences({ showTafsir: e.target.checked })}
                      />
                    </label>
                    {showTafsir && (
                      <select
                        className="select"
                        style={{ background: 'rgba(0,0,0,0.35)', color: '#fff', borderColor: 'rgba(212,175,55,0.3)' }}
                        value={preferences.tafsirEdition}
                        onChange={(e) => updatePreferences({ tafsirEdition: e.target.value as TafsirEdition })}
                      >
                        {TAFSIR_EDITIONS.map((ed) => (
                          <option key={ed.id} value={ed.id} style={{ background: '#052720', color: '#fff' }}>
                            {isUr ? ed.nameUr : ed.nameEn}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: ARABIC FONT, LINE SPACING, THEME & BRIGHTNESS */}
              {drawerTab === 'display' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="mushaf-drawer-card">
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f3d782', marginBottom: 8 }}>
                      {isUr ? 'مصحف پیپر تھیم' : 'Mushaf Paper & Theme'}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                      {(
                        [
                          { id: 'mushaf-ivory', label: 'Ivory', theme: 'day' as const },
                          { id: 'sepia-parchment', label: 'Sepia', theme: 'day' as const },
                          { id: 'night-emerald', label: 'Night', theme: 'night' as const },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          className={`btn btn-sm ${readerTheme === opt.id ? 'btn-gold' : ''}`}
                          onClick={() =>
                            updatePreferences({ readerTheme: opt.id, theme: opt.theme })
                          }
                        >
                          {opt.id === 'night-emerald' ? <Moon size={13} /> : <Sun size={13} />}
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mushaf-drawer-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label style={{ fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>{isUr ? 'عربی فونٹ سائز' : 'Arabic Font Size'}</span>
                        <strong>{preferences.arabicFontSize}px</strong>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={42}
                        value={preferences.arabicFontSize}
                        onChange={(e) => updatePreferences({ arabicFontSize: Number(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </label>

                    <label style={{ fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>{isUr ? 'سطروں کا فاصلہ' : 'Arabic Line Spacing'}</span>
                        <strong>{arabicLineHeight.toFixed(2)}×</strong>
                      </div>
                      <input
                        type="range"
                        min={1.7}
                        max={2.8}
                        step={0.05}
                        value={arabicLineHeight}
                        onChange={(e) => updatePreferences({ arabicLineHeight: Number(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </label>

                    <label style={{ fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>{isUr ? 'صفحہ زوم' : 'Mushaf Zoom'}</span>
                        <strong>{Math.round(zoom * 100)}%</strong>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={1.4}
                        step={0.05}
                        value={zoom}
                        onChange={(e) => updatePreferences({ mushafZoom: Number(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </label>

                    <label style={{ fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>{isUr ? 'اردو فونٹ سائز' : 'Urdu Font Size'}</span>
                        <strong>{preferences.urduFontSize}px</strong>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={28}
                        value={preferences.urduFontSize}
                        onChange={(e) => updatePreferences({ urduFontSize: Number(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </label>

                    <label style={{ fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>{isUr ? 'اسکرین روشنی (ڈمر)' : 'Reading Brightness'}</span>
                        <strong>{Math.round(brightness * 100)}%</strong>
                      </div>
                      <input
                        type="range"
                        min={0.55}
                        max={1}
                        step={0.05}
                        value={brightness}
                        onChange={(e) => updatePreferences({ readerBrightness: Number(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </label>

                    <button
                      className="btn btn-sm btn-gold"
                      onClick={() => {
                        setToolsDrawerOpen(false);
                        setChromeHidden(true);
                      }}
                    >
                      <EyeOff size={14} />
                      <span>{isUr ? 'مکمل اسکرین ریڈنگ موڈ' : 'Enter Pure Full-Screen Reading'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 4: BOOKMARKS MANAGER & LISTENING CONTROLS */}
              {drawerTab === 'bookmarks' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Listening Controls inside Menu */}
                  <div className="mushaf-drawer-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: '#f3d782' }}>
                      <Headphones size={14} />
                      <span>{isUr ? 'تلاوت کنٹرولز' : 'Quran Listening Controls'}</span>
                    </div>
                    <select
                      className="select"
                      style={{ background: 'rgba(0,0,0,0.35)', color: '#fff', borderColor: 'rgba(212,175,55,0.3)' }}
                      value={reciterId}
                      onChange={(e) => changeReciter(e.target.value)}
                    >
                      {VERIFIED_RECITERS.map((r) => (
                        <option key={r.id} value={r.id} style={{ background: '#052720', color: '#fff' }}>
                          {r.name} ({r.region})
                        </option>
                      ))}
                    </select>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-sm btn-gold"
                        onClick={() => (isCurrentSurahPlaying ? togglePlayPause() : playSurah(primarySurahNum))}
                      >
                        {isCurrentSurahPlaying ? <Pause size={13} /> : <Play size={13} />}
                        <span>
                          {isCurrentSurahPlaying
                            ? isUr
                              ? 'وقفہ'
                              : 'Pause'
                            : isUr
                            ? 'مکمل سورت سنیں'
                            : `Play ${primarySurahMeta?.englishName || `Surah ${primarySurahNum}`}`}
                        </span>
                      </button>
                      <select
                        className="select"
                        style={{ width: 'auto', padding: '5px 8px', fontSize: '0.76rem', background: 'rgba(0,0,0,0.35)', color: '#fff' }}
                        value={playbackRate}
                        onChange={(e) => setPlaybackRate(Number(e.target.value))}
                        aria-label="Playback speed"
                      >
                        {[0.75, 1, 1.25, 1.5].map((sp) => (
                          <option key={sp} value={sp} style={{ background: '#052720' }}>
                            {sp}x
                          </option>
                        ))}
                      </select>
                      <select
                        className="select"
                        style={{ width: 'auto', padding: '5px 8px', fontSize: '0.76rem', background: 'rgba(0,0,0,0.35)', color: '#fff' }}
                        value={repeatMode}
                        onChange={(e) => setRepeatMode(e.target.value as 'off' | 'ayah' | 'surah' | 'range')}
                        aria-label="Repeat mode"
                      >
                        <option value="off" style={{ background: '#052720' }}>No Repeat</option>
                        <option value="ayah" style={{ background: '#052720' }}>Repeat Ayah</option>
                        <option value="surah" style={{ background: '#052720' }}>Repeat Surah</option>
                      </select>
                    </div>
                    <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>
                      {isUr ? 'موجودہ قاری:' : 'Active Qari:'} {activeReciter.name}
                    </div>
                  </div>

                  {/* Save Current Page with Optional Label */}
                  <div className="mushaf-drawer-card">
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f3d782', marginBottom: 6 }}>
                      {isUr ? `صفحہ ${pageNum} کو لیبل کے ساتھ محفوظ کریں` : `Save Page ${pageNum} with Optional Label`}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveLabeledPageBookmark(bookmarkLabelInput);
                      }}
                      style={{ display: 'flex', gap: 6 }}
                    >
                      <input
                        className="input"
                        style={{ background: 'rgba(0,0,0,0.28)', color: '#fff', borderColor: 'rgba(212,175,55,0.28)', fontSize: '0.8rem' }}
                        placeholder={isUr ? 'لیبل (مثلاً: منزل ۱ / حفظ)' : 'Label (e.g. Khatam, Hifz)'}
                        value={bookmarkLabelInput}
                        onChange={(e) => setBookmarkLabelInput(e.target.value)}
                      />
                      <button type="submit" className="btn btn-sm btn-gold">
                        <Plus size={14} /> {isUr ? 'محفوظ' : 'Add'}
                      </button>
                    </form>
                  </div>

                  {/* Saved Bookmarks List */}
                  <div className="mushaf-drawer-card">
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f3d782', marginBottom: 8 }}>
                      {isUr ? `محفوظ بک مارکس (${bookmarks.length})` : `Saved Bookmarks (${bookmarks.length})`}
                    </div>
                    {bookmarks.length === 0 ? (
                      <div style={{ fontSize: '0.78rem', opacity: 0.75 }}>
                        {isUr ? 'ابھی تک کوئی بک مارک محفوظ نہیں۔' : 'No bookmarks saved yet.'}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
                        {bookmarks.map((bm) => (
                          <div
                            key={bm.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              padding: '8px 10px',
                              borderRadius: 10,
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(212,175,55,0.2)',
                            }}
                          >
                            <button
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#faf6ec',
                                textAlign: 'left',
                                cursor: 'pointer',
                                flex: 1,
                                minWidth: 0,
                              }}
                              onClick={() => {
                                if (bm.refId.startsWith('page:')) {
                                  const targetP = Number(bm.refId.replace('page:', ''));
                                  if (targetP >= 1 && targetP <= 604) goToPage(targetP);
                                } else if (bm.surahNumber && meta?.surahs[bm.surahNumber - 1]) {
                                  goToPage(meta.surahs[bm.surahNumber - 1].startPage);
                                }
                                setToolsDrawerOpen(false);
                              }}
                            >
                              <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>{bm.title}</div>
                              {bm.note && (
                                <div style={{ fontSize: '0.7rem', opacity: 0.72 }}>{bm.note}</div>
                              )}
                            </button>
                            <button
                              className="icon-btn"
                              style={{ width: 28, height: 28, background: 'rgba(255,255,255,0.08)', color: '#f8a5a5', borderColor: 'transparent' }}
                              onClick={() => removeBookmark(bm.id)}
                              aria-label="Delete bookmark"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
