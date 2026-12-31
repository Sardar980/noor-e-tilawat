import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  Share2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { JUZ_NAMES } from '../data/islamicContent';
import { SEVEN_MANZILS } from '../data/manzils';
import { getReciterById, VERIFIED_RECITERS } from '../data/reciters';
import { SPECIAL_SELECTIONS } from '../data/specialSurahs';
import {
  loadQuranUthmani,
  loadSurahTafsir,
  loadTranslation,
  stripBismillahPrefix,
  TAFSIR_EDITIONS,
  toArabicIndicDigits,
  TRANSLATION_EDITIONS,
} from '../services/quranData';
import type { AyahRecord, ReadingMode, TafsirEdition, TranslationEdition } from '../types';
import { MadinahMushafReader } from '../components/MadinahMushafReader';
import { ManzilView } from './ManzilPage';

interface DisplayedVerse {
  surah: number;
  surahNameAr: string;
  surahNameEn: string;
  ayah: AyahRecord;
  translation: string;
  showSurahHeader?: boolean;
}

export function QuranPage() {
  const {
    meta,
    quranTarget,
    openQuran,
    quranViewMode,
    setQuranViewMode,
    navigateBack,
    preferences,
    updatePreferences,
    markReadPosition,
    bookmarks,
    toggleBookmark,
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
    changeReciter,
  } = useAudio();

  const isUr = preferences.language === 'ur';

  const [searchQuery, setSearchQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');

  const [uthmani, setUthmani] = useState<Record<string, AyahRecord[]> | null>(null);
  const [translationMap, setTranslationMap] = useState<Record<string, string[]> | null>(null);
  const [loadingText, setLoadingText] = useState(true);

  // Active reading context
  const [readerMode, setReaderMode] = useState<'surah' | 'juz' | 'manzil' | 'page' | 'special'>(
    quranTarget.mode && quranTarget.mode !== 'mushaf' ? quranTarget.mode : 'surah'
  );
  const [activeSurah, setActiveSurah] = useState<number>(quranTarget.surah || 1);
  const [activeJuz, setActiveJuz] = useState<number>(quranTarget.juz || 1);
  const [activeManzil, setActiveManzil] = useState<number>(quranTarget.manzil || 1);
  const [manzilSurahFilter, setManzilSurahFilter] = useState<number | 'all'>('all');
  const [activePage, setActivePage] = useState<number>(quranTarget.page || 1);
  const [activeSpecialId, setActiveSpecialId] = useState<string>(quranTarget.specialId || 'surah-yaseen');
  const [jumpAyah, setJumpAyah] = useState<number>(quranTarget.ayah || 1);

  // Tafseer state per verse key `${surah}:${ayah}`
  const [openTafsirKey, setOpenTafsirKey] = useState<string | null>(null);
  const [tafsirCache, setTafsirCache] = useState<Record<string, { ayahs: Record<string, string>; source: string; error?: string }>>({});
  const [tafsirLoading, setTafsirLoading] = useState(false);

  // Sync external navigation targets (Resume Reading, Mushaf, Manzil, Popular Surah, Drawer)
  useEffect(() => {
    if (!quranTarget.nonce) return;
    if (quranTarget.mode === 'mushaf' || quranTarget.mode === 'page') {
      if (quranTarget.page) {
        setActivePage(quranTarget.page);
      } else if (quranTarget.surah && meta?.surahs[quranTarget.surah - 1]) {
        setActivePage(meta.surahs[quranTarget.surah - 1].startPage);
      }
      setOpenTafsirKey(null);
    } else if (quranTarget.mode === 'manzil' && quranTarget.manzil) {
      setReaderMode('manzil');
      setActiveManzil(quranTarget.manzil);
      const mInfo = SEVEN_MANZILS[quranTarget.manzil - 1];
      setManzilSurahFilter(mInfo ? mInfo.startSurah : 'all');
      setOpenTafsirKey(null);
    } else if (quranTarget.mode === 'juz' && quranTarget.juz) {
      setReaderMode('juz');
      setActiveJuz(quranTarget.juz);
      setOpenTafsirKey(null);
    } else if (quranTarget.mode === 'special' && quranTarget.specialId) {
      setReaderMode('special');
      setActiveSpecialId(quranTarget.specialId);
      setOpenTafsirKey(null);
    } else if (quranTarget.surah) {
      setReaderMode('surah');
      setActiveSurah(quranTarget.surah);
      setJumpAyah(quranTarget.ayah || 1);
      setOpenTafsirKey(null);
    }
  }, [quranTarget, meta]);

  // Load Uthmani + Selected Translation
  useEffect(() => {
    let mounted = true;
    setLoadingText(true);
    Promise.all([loadQuranUthmani(), loadTranslation(preferences.translationEdition)])
      .then(([u, t]) => {
        if (!mounted) return;
        setUthmani(u);
        setTranslationMap(t);
        setLoadingText(false);
      })
      .catch(() => {
        if (mounted) setLoadingText(false);
      });
    return () => {
      mounted = false;
    };
  }, [preferences.translationEdition]);

  // Scroll to target Ayah when switching to reader with specific ayah
  useEffect(() => {
    if (quranViewMode === 'reader' && !loadingText && jumpAyah > 1) {
      const id = window.setTimeout(() => {
        const el = document.getElementById(`ayah-${activeSurah}-${jumpAyah}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      return () => window.clearTimeout(id);
    }
  }, [quranViewMode, loadingText, activeSurah, jumpAyah]);

  const filteredSurahs = useMemo(() => {
    if (!meta) return [];
    const q = searchQuery.trim().toLowerCase();
    return meta.surahs.filter((s) => {
      if (revelationFilter !== 'all' && s.revelationType !== revelationFilter) return false;
      if (!q) return true;
      return (
        String(s.number) === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(searchQuery.trim())
      );
    });
  }, [meta, searchQuery, revelationFilter]);

  const activeTranslationInfo =
    TRANSLATION_EDITIONS.find((e) => e.id === preferences.translationEdition) || TRANSLATION_EDITIONS[0];

  const activeTafsirInfo =
    TAFSIR_EDITIONS.find((e) => e.id === preferences.tafsirEdition) || TAFSIR_EDITIONS[0];

  const currentManzilInfo = SEVEN_MANZILS[activeManzil - 1] || SEVEN_MANZILS[0];
  const manzilSurahs = useMemo(() => {
    if (!meta) return [];
    return meta.surahs.filter(
      (s) => s.number >= currentManzilInfo.startSurah && s.number <= currentManzilInfo.endSurah
    );
  }, [meta, currentManzilInfo]);

  const displayedVerses = useMemo<DisplayedVerse[]>(() => {
    if (!meta || !uthmani || !translationMap) return [];
    const out: DisplayedVerse[] = [];

    if (readerMode === 'surah') {
      const sMeta = meta.surahs[activeSurah - 1];
      const ayahs = uthmani[String(activeSurah)] || [];
      const trans = translationMap[String(activeSurah)] || [];
      ayahs.forEach((a, idx) => {
        out.push({
          surah: activeSurah,
          surahNameAr: sMeta?.name || '',
          surahNameEn: sMeta?.englishName || `Surah ${activeSurah}`,
          ayah: a,
          translation: trans[idx] || '',
          showSurahHeader: idx === 0,
        });
      });
    } else if (readerMode === 'juz') {
      let lastS = -1;
      for (let sn = 1; sn <= 114; sn++) {
        const sMeta = meta.surahs[sn - 1];
        if (!sMeta.juzs.includes(activeJuz)) continue;
        const ayahs = uthmani[String(sn)] || [];
        const trans = translationMap[String(sn)] || [];
        ayahs.forEach((a, idx) => {
          if (a.j === activeJuz) {
            out.push({
              surah: sn,
              surahNameAr: sMeta.name,
              surahNameEn: sMeta.englishName,
              ayah: a,
              translation: trans[idx] || '',
              showSurahHeader: sn !== lastS,
            });
            lastS = sn;
          }
        });
      }
    } else if (readerMode === 'manzil') {
      let lastS = -1;
      const startSn = currentManzilInfo.startSurah;
      const endSn = currentManzilInfo.endSurah;
      for (let sn = startSn; sn <= endSn; sn++) {
        if (manzilSurahFilter !== 'all' && sn !== manzilSurahFilter) continue;
        const sMeta = meta.surahs[sn - 1];
        const ayahs = uthmani[String(sn)] || [];
        const trans = translationMap[String(sn)] || [];
        ayahs.forEach((a, idx) => {
          if (a.m === activeManzil) {
            out.push({
              surah: sn,
              surahNameAr: sMeta.name,
              surahNameEn: sMeta.englishName,
              ayah: a,
              translation: trans[idx] || '',
              showSurahHeader: sn !== lastS,
            });
            lastS = sn;
          }
        });
      }
    } else if (readerMode === 'page') {
      let lastS = -1;
      for (let sn = 1; sn <= 114; sn++) {
        const sMeta = meta.surahs[sn - 1];
        if (activePage < sMeta.startPage || activePage > sMeta.endPage) continue;
        const ayahs = uthmani[String(sn)] || [];
        const trans = translationMap[String(sn)] || [];
        ayahs.forEach((a, idx) => {
          if (a.p === activePage) {
            out.push({
              surah: sn,
              surahNameAr: sMeta.name,
              surahNameEn: sMeta.englishName,
              ayah: a,
              translation: trans[idx] || '',
              showSurahHeader: sn !== lastS,
            });
            lastS = sn;
          }
        });
      }
    } else if (readerMode === 'special') {
      const sel = SPECIAL_SELECTIONS.find((s) => s.id === activeSpecialId) || SPECIAL_SELECTIONS[0];
      for (const range of sel.ranges) {
        const sMeta = meta.surahs[range.surah - 1];
        const ayahs = uthmani[String(range.surah)] || [];
        const trans = translationMap[String(range.surah)] || [];
        const end = range.endAyah ?? ayahs.length;
        let firstInRange = true;
        for (let aNum = range.startAyah; aNum <= end; aNum++) {
          const a = ayahs[aNum - 1];
          if (!a) continue;
          out.push({
            surah: range.surah,
            surahNameAr: sMeta.name,
            surahNameEn: sMeta.englishName,
            ayah: a,
            translation: trans[aNum - 1] || '',
            showSurahHeader: firstInRange,
          });
          firstInRange = false;
        }
      }
    }
    return out;
  }, [
    meta,
    uthmani,
    translationMap,
    readerMode,
    activeSurah,
    activeJuz,
    activeManzil,
    manzilSurahFilter,
    currentManzilInfo,
    activePage,
    activeSpecialId,
  ]);

  const handleOpenSurah = (sn: number, ayahNum = 1) => {
    setReaderMode('surah');
    setActiveSurah(sn);
    setJumpAyah(ayahNum);
    setQuranViewMode('reader');
    setOpenTafsirKey(null);
    const sMeta = meta?.surahs[sn - 1];
    if (sMeta) {
      markReadPosition(sn, ayahNum, sMeta.startPage, sMeta.juzs[0] || 1, false);
    }
  };

  const handleOpenJuz = (juzNum: number) => {
    setReaderMode('juz');
    setActiveJuz(juzNum);
    setQuranViewMode('reader');
    setOpenTafsirKey(null);
    const jMeta = meta?.juzs[juzNum - 1];
    if (jMeta) {
      markReadPosition(jMeta.startSurah, jMeta.startAyah, jMeta.startPage, juzNum, false);
    }
  };

  const handleOpenManzil = (manzilNum: number) => {
    const clamped = Math.max(1, Math.min(7, manzilNum));
    const mInfo = SEVEN_MANZILS[clamped - 1];
    setReaderMode('manzil');
    setActiveManzil(clamped);
    setManzilSurahFilter(mInfo.startSurah);
    setQuranViewMode('reader');
    setOpenTafsirKey(null);
    const sMeta = meta?.surahs[mInfo.startSurah - 1];
    if (sMeta) {
      markReadPosition(mInfo.startSurah, 1, sMeta.startPage, sMeta.juzs[0] || 1, false);
    }
  };

  const handleOpenPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(604, pageNum));
    setActivePage(clamped);
    setQuranViewMode('mushaf');
    setOpenTafsirKey(null);
  };

  const handleToggleTafsir = async (surahNum: number, ayahNum: number) => {
    const key = `${surahNum}:${ayahNum}`;
    if (openTafsirKey === key) {
      setOpenTafsirKey(null);
      return;
    }
    setOpenTafsirKey(key);
    const cacheId = `${preferences.tafsirEdition}:${surahNum}`;
    if (!tafsirCache[cacheId]) {
      setTafsirLoading(true);
      const res = await loadSurahTafsir(preferences.tafsirEdition, surahNum);
      setTafsirCache((prev) => ({ ...prev, [cacheId]: res }));
      setTafsirLoading(false);
    }
  };

  const handleTafsirEditionChange = async (ed: TafsirEdition) => {
    updatePreferences({ tafsirEdition: ed });
    if (openTafsirKey) {
      const [snStr] = openTafsirKey.split(':');
      const sn = Number(snStr);
      const cacheId = `${ed}:${sn}`;
      if (!tafsirCache[cacheId]) {
        setTafsirLoading(true);
        const res = await loadSurahTafsir(ed, sn);
        setTafsirCache((prev) => ({ ...prev, [cacheId]: res }));
        setTafsirLoading(false);
      }
    }
  };

  const handleShareAyah = async (v: DisplayedVerse) => {
    const text = `${v.ayah.t}\n\n${v.translation}\n— Holy Quran, ${v.surahNameEn} (${v.surah}:${v.ayah.n}) | ${activeTranslationInfo.nameEn}\nShared via نورِ تلاوت | Noor-e-Tilawat`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Quran ${v.surah}:${v.ayah.n}`, text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast(isUr ? 'آیت حوالہ سمیت کاپی ہو گئی' : `Copied Quran ${v.surah}:${v.ayah.n} with reference.`);
      }
    } catch {
      // dismissed
    }
  };

  const currentSurahMeta = meta?.surahs[activeSurah - 1];
  const currentReciter = getReciterById(preferences.selectedReciterId);
  const currentSpecial = SPECIAL_SELECTIONS.find((s) => s.id === activeSpecialId);

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Quran Navigation Mode Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.35rem' }}>
            {isUr ? 'القرآن الکریم — مکمل عثمانی مصحف' : 'The Holy Quran — Complete Uthmani Mushaf'}
          </h1>
          <p className="section-subtitle">
            {isUr
              ? '۱۱۴ سورتیں • ۳۰ پارے • ۷ منازل • ۶۲۳۶ آیات • ۶۰۴ صفحات (مکمل آف لائن)'
              : '114 Surahs • 30 Paras • 7 Manzils • 6,236 Ayahs • 604 Pages (Verified Offline Text)'}
          </p>
        </div>

        <div className="segmented" role="tablist">
          <button
            id="tab-quran-mushaf"
            className={`segmented-btn ${quranViewMode === 'mushaf' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('mushaf')}
          >
            {isUr ? 'مکمل مصحف (۶۰۴)' : '15-Line Mushaf'}
          </button>
          <button
            id="tab-quran-surahs"
            className={`segmented-btn ${quranViewMode === 'surahs' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('surahs')}
          >
            {isUr ? 'سورتیں (۱۱۴)' : 'Surahs (114)'}
          </button>
          <button
            id="tab-quran-juzs"
            className={`segmented-btn ${quranViewMode === 'juzs' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('juzs')}
          >
            {isUr ? 'پارے (۳۰)' : 'Paras (30)'}
          </button>
          <button
            id="tab-quran-manzil"
            className={`segmented-btn ${quranViewMode === 'manzil' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('manzil')}
          >
            {isUr ? 'منزل (۷)' : 'Manzil (7)'}
          </button>
          <button
            id="tab-quran-pages"
            className={`segmented-btn ${quranViewMode === 'pages' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('pages')}
          >
            {isUr ? 'صفحات' : 'Pages'}
          </button>
          <button
            id="tab-quran-special"
            className={`segmented-btn ${quranViewMode === 'special' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('special')}
          >
            {isUr ? 'منتخب' : 'Special'}
          </button>
          <button
            id="tab-quran-reader"
            className={`segmented-btn ${quranViewMode === 'reader' ? 'active' : ''}`}
            onClick={() => setQuranViewMode('reader')}
          >
            {isUr ? 'آیت ریڈر' : 'Verse Reader'}
          </button>
        </div>
      </div>

      {/* FULL-PAGE 15-LINE MADINAH MUSHAF VIEW */}
      {quranViewMode === 'mushaf' && (
        <MadinahMushafReader
          initialPage={activePage}
          onPageChange={(p) => setActivePage(p)}
        />
      )}

      {/* SURAH INDEX VIEW */}
      {quranViewMode === 'surahs' && (
        <>
          <div className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                id="input-surah-search"
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder={isUr ? 'سورۃ کا نام یا نمبر تلاش کریں (مثلاً یٰس، 36)...' : 'Search Surah name or number (e.g. Yaseen, Rahman, 36)...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="segmented">
              {(['all', 'Meccan', 'Medinan'] as const).map((f) => (
                <button
                  key={f}
                  className={`segmented-btn ${revelationFilter === f ? 'active' : ''}`}
                  onClick={() => setRevelationFilter(f)}
                >
                  {f === 'all' ? (isUr ? 'سب (۱۱۴)' : 'All') : f === 'Meccan' ? (isUr ? 'مکی' : 'Meccan') : isUr ? 'مدنی' : 'Medinan'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-3">
            {filteredSurahs.map((s) => (
              <div
                key={s.number}
                id={`surah-card-${s.number}`}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer' }}
                onClick={() => handleOpenSurah(s.number, 1)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 11,
                        background: 'var(--emerald-800)',
                        color: 'var(--gold-400)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        flexShrink: 0,
                      }}
                    >
                      {s.number}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{s.englishName}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {s.englishNameTranslation} • {s.ayahCount} {isUr ? 'آیات' : 'Ayahs'}
                      </div>
                    </div>
                  </div>
                  <div className="font-arabic" style={{ fontSize: '1.35rem', color: 'var(--emerald-700)' }}>
                    {s.name}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <span>
                    {s.revelationType} • Para {s.juzs[0]}
                    {s.juzs.length > 1 ? `–${s.juzs[s.juzs.length - 1]}` : ''} • p.{s.startPage}
                  </span>
                  <button
                    className="btn btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      playSurah(s.number);
                    }}
                    aria-label={`Play Surah ${s.englishName}`}
                  >
                    <Play size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* PARA / JUZ INDEX VIEW (ALL 30 PARAS) */}
      {quranViewMode === 'juzs' && meta && (
        <div className="grid-3">
          {meta.juzs.map((j) => {
            const jLabel = JUZ_NAMES[j.juz - 1];
            const startS = meta.surahs[j.startSurah - 1];
            const endS = meta.surahs[j.endSurah - 1];
            return (
              <div
                key={j.juz}
                id={`juz-card-${j.juz}`}
                className="card"
                style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8 }}
                onClick={() => handleOpenJuz(j.juz)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="status-pill gold">
                    {isUr ? `پارہ ${j.juz}` : `Para / Juz ${j.juz}`}
                  </span>
                  <span className="font-arabic" style={{ fontSize: '1.35rem', color: 'var(--emerald-700)' }}>
                    {jLabel?.ar}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{isUr ? jLabel?.ur : jLabel?.en}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {startS?.englishName} {j.startSurah}:{j.startAyah} → {endS?.englishName} {j.endSurah}:{j.endAyah}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {j.ayahCount} {isUr ? 'آیات' : 'Ayahs'} • Pages {j.startPage}–{j.endPage}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7 MANZIL INDEX VIEW */}
      {quranViewMode === 'manzil' && <ManzilView />}

      {/* PAGE JUMP VIEW (604 MUSHAF PAGES) */}
      {quranViewMode === 'pages' && meta && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label style={{ fontWeight: 700 }}>{isUr ? 'مصحف صفحہ نمبر (1–604):' : 'Jump to Mushaf Page (1–604):'}</label>
            <input
              type="number"
              min={1}
              max={604}
              className="input"
              style={{ width: 120 }}
              value={activePage}
              onChange={(e) => setActivePage(Math.max(1, Math.min(604, Number(e.target.value) || 1)))}
            />
            <button className="btn btn-primary" onClick={() => handleOpenPage(activePage)}>
              <BookOpen size={16} /> {isUr ? 'صفحہ کھولیں' : 'Open Page'}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
            {meta.juzs.map((j) => (
              <button
                key={j.juz}
                className="btn"
                style={{ justifyContent: 'space-between' }}
                onClick={() => handleOpenPage(j.startPage)}
              >
                <span>Para {j.juz}</span>
                <span style={{ color: 'var(--gold-600)' }}>p. {j.startPage}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SPECIAL SURAHS QUICK TAB */}
      {quranViewMode === 'special' && (
        <div className="grid-2">
          {SPECIAL_SELECTIONS.map((sel) => (
            <div key={sel.id} className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{isUr ? sel.titleUr : sel.titleEn}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {isUr ? sel.subtitleUr : sel.subtitleEn}
                  </div>
                </div>
                <span className="font-arabic" style={{ fontSize: '1.35rem', color: 'var(--emerald-700)' }}>
                  {sel.titleAr}
                </span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {isUr ? sel.recommendedTimeUr : sel.recommendedTimeEn} • {sel.reference}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-sm btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => openQuran({ surah: sel.primarySurah, mode: 'special', specialId: sel.id, openInReader: true })}
                >
                  <Sparkles size={14} /> {isUr ? 'مکمل تلاوت کھولیں' : 'Open Selection'}
                </button>
                <button className="btn btn-sm" onClick={() => playSurah(sel.primarySurah)}>
                  <Play size={14} /> {isUr ? 'آڈیو' : 'Audio'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MUSHAF READER VIEW */}
      {quranViewMode === 'reader' && (
        <>
          {/* Back + Reader Control Toolbar */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button id="btn-reader-back" className="btn btn-sm" onClick={navigateBack}>
                <ArrowLeft size={15} /> {isUr ? 'واپس' : 'Back'}
              </button>

              {/* Reading Mode Switcher */}
              <div className="segmented">
                {(
                  [
                    { id: 'arabic-urdu', en: 'Arabic + Translation', ur: 'عربی + ترجمہ' },
                    { id: 'arabic-only', en: 'Arabic Only', ur: 'صرف عربی' },
                    { id: 'translation-only', en: 'Translation Only', ur: 'صرف ترجمہ' },
                  ] as Array<{ id: ReadingMode; en: string; ur: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    id={`btn-mode-${m.id}`}
                    className={`segmented-btn ${preferences.readingMode === m.id ? 'active' : ''}`}
                    onClick={() => updatePreferences({ readingMode: m.id })}
                  >
                    {isUr ? m.ur : m.en}
                  </button>
                ))}
              </div>

              {/* Mushaf Layout Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    updatePreferences({
                      mushafView: preferences.mushafView === 'ayah-cards' ? 'mushaf-flow' : 'ayah-cards',
                    })
                  }
                >
                  <Eye size={14} />
                  {preferences.mushafView === 'ayah-cards'
                    ? isUr
                      ? 'مصحف صفحہ انداز'
                      : 'Mushaf Flow View'
                    : isUr
                    ? 'آیت بہ آیت انداز'
                    : 'Ayah Cards View'}
                </button>

                {/* Arabic Font Size Controls */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <button
                    className="icon-btn"
                    style={{ width: 32, height: 32 }}
                    onClick={() => updatePreferences({ arabicFontSize: Math.max(22, preferences.arabicFontSize - 2) })}
                    aria-label="Decrease Arabic font size"
                  >
                    <Minus size={14} />
                  </button>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, minWidth: 38, textAlign: 'center' }}>
                    {preferences.arabicFontSize}px
                  </span>
                  <button
                    className="icon-btn"
                    style={{ width: 32, height: 32 }}
                    onClick={() => updatePreferences({ arabicFontSize: Math.min(44, preferences.arabicFontSize + 2) })}
                    aria-label="Increase Arabic font size"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Translation, Reciter & Jump Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 10 }}>
              <select
                id="select-translation"
                className="select"
                value={preferences.translationEdition}
                onChange={(e) => updatePreferences({ translationEdition: e.target.value as TranslationEdition })}
                aria-label="Select translation edition"
              >
                {TRANSLATION_EDITIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {isUr ? t.nameUr : t.nameEn}
                  </option>
                ))}
              </select>

              <select
                id="select-reader-reciter"
                className="select"
                value={preferences.selectedReciterId}
                onChange={(e) => changeReciter(e.target.value)}
                aria-label="Select Quran reciter"
              >
                {VERIFIED_RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.region})
                  </option>
                ))}
              </select>

              {readerMode === 'surah' && currentSurahMeta && (
                <select
                  id="select-jump-ayah"
                  className="select"
                  value={jumpAyah}
                  onChange={(e) => {
                    const aNum = Number(e.target.value);
                    setJumpAyah(aNum);
                    const el = document.getElementById(`ayah-${activeSurah}-${aNum}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  aria-label="Jump to Ayah"
                >
                  {Array.from({ length: currentSurahMeta.ayahCount }, (_, i) => i + 1).map((aNum) => (
                    <option key={aNum} value={aNum}>
                      {isUr ? `آیت نمبر ${aNum}` : `Jump to Ayah ${aNum}`}
                    </option>
                  ))}
                </select>
              )}

              {readerMode === 'manzil' && (
                <select
                  id="select-manzil-surah"
                  className="select"
                  value={String(manzilSurahFilter)}
                  onChange={(e) => setManzilSurahFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  aria-label="Select Surah inside Manzil"
                >
                  {manzilSurahs.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.englishName} ({s.ayahCount} Ayahs)
                    </option>
                  ))}
                  <option value="all">
                    All {manzilSurahs.length} Surahs in Manzil {activeManzil} ({currentManzilInfo.ayahCount} Ayahs)
                  </option>
                </select>
              )}

              <button
                className="btn btn-primary"
                onClick={() =>
                  playSurah(
                    readerMode === 'surah'
                      ? activeSurah
                      : readerMode === 'manzil'
                      ? typeof manzilSurahFilter === 'number'
                        ? manzilSurahFilter
                        : currentManzilInfo.startSurah
                      : readerMode === 'special'
                      ? currentSpecial?.primarySurah || 1
                      : displayedVerses[0]?.surah || 1
                  )
                }
              >
                <Volume2 size={16} />
                <span>{isUr ? `مکمل تلاوت (${currentReciter.nameUr})` : 'Play Full Surah'}</span>
              </button>
            </div>
          </div>

          {/* Prev / Next Navigation Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {readerMode === 'surah' && (
              <>
                <button className="btn btn-sm" disabled={activeSurah <= 1} onClick={() => handleOpenSurah(activeSurah - 1, 1)}>
                  <ChevronLeft size={16} /> {isUr ? 'پچھلی سورۃ' : 'Previous Surah'}
                </button>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  {currentSurahMeta?.number}. {currentSurahMeta?.englishName} ({currentSurahMeta?.ayahCount} Ayahs)
                </span>
                <button className="btn btn-sm" disabled={activeSurah >= 114} onClick={() => handleOpenSurah(activeSurah + 1, 1)}>
                  {isUr ? 'اگلی سورۃ' : 'Next Surah'} <ChevronRight size={16} />
                </button>
              </>
            )}

            {readerMode === 'juz' && (
              <>
                <button className="btn btn-sm" disabled={activeJuz <= 1} onClick={() => handleOpenJuz(activeJuz - 1)}>
                  <ChevronLeft size={16} /> {isUr ? 'پچھلا پارہ' : 'Previous Para'}
                </button>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  Para / Juz {activeJuz} — {JUZ_NAMES[activeJuz - 1]?.en} ({JUZ_NAMES[activeJuz - 1]?.ar})
                </span>
                <button className="btn btn-sm" disabled={activeJuz >= 30} onClick={() => handleOpenJuz(activeJuz + 1)}>
                  {isUr ? 'اگلا پارہ' : 'Next Para'} <ChevronRight size={16} />
                </button>
              </>
            )}

            {readerMode === 'manzil' && (
              <>
                <button className="btn btn-sm" disabled={activeManzil <= 1} onClick={() => handleOpenManzil(activeManzil - 1)}>
                  <ChevronLeft size={16} /> {isUr ? 'پچھلی منزل' : 'Previous Manzil'}
                </button>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  {isUr ? currentManzilInfo.titleUr : currentManzilInfo.titleEn} • {currentManzilInfo.surahRangeEn} ({currentManzilInfo.ayahCount} Ayahs)
                </span>
                <button className="btn btn-sm" disabled={activeManzil >= 7} onClick={() => handleOpenManzil(activeManzil + 1)}>
                  {isUr ? 'اگلی منزل' : 'Next Manzil'} <ChevronRight size={16} />
                </button>
              </>
            )}

            {readerMode === 'page' && (
              <>
                <button className="btn btn-sm" disabled={activePage <= 1} onClick={() => handleOpenPage(activePage - 1)}>
                  <ChevronLeft size={16} /> {isUr ? 'پچھلا صفحہ' : 'Previous Page'}
                </button>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Mushaf Page {activePage} / 604</span>
                <button className="btn btn-sm" disabled={activePage >= 604} onClick={() => handleOpenPage(activePage + 1)}>
                  {isUr ? 'اگلا صفحہ' : 'Next Page'} <ChevronRight size={16} />
                </button>
              </>
            )}

            {readerMode === 'special' && currentSpecial && (
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <button className="btn btn-sm" onClick={() => setQuranViewMode('special')}>
                  <ChevronLeft size={15} /> {isUr ? 'منتخب فہرست' : 'All Special Selections'}
                </button>
                <span style={{ fontWeight: 700 }}>
                  {isUr ? currentSpecial.titleUr : currentSpecial.titleEn} • {currentSpecial.reference}
                </span>
              </div>
            )}
          </div>

          {/* Mushaf Frame */}
          <div className="mushaf-frame">
            {loadingText ? (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                Loading verified Uthmani Quran & translation...
              </div>
            ) : preferences.mushafView === 'mushaf-flow' && preferences.readingMode !== 'translation-only' ? (
              <div>
                {readerMode === 'surah' && currentSurahMeta && (
                  <div className="mushaf-surah-banner">
                    <div className="font-arabic" style={{ fontSize: '2rem', color: 'var(--gold-400)' }}>
                      {currentSurahMeta.name}
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                      {currentSurahMeta.englishName} — {currentSurahMeta.englishNameTranslation}
                    </div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.8, marginTop: 4 }}>
                      {currentSurahMeta.revelationType} • {currentSurahMeta.ayahCount} Ayahs • Para {currentSurahMeta.juzs.join(', ')}
                    </div>
                  </div>
                )}

                {readerMode === 'surah' && activeSurah !== 1 && activeSurah !== 9 && (
                  <div className="mushaf-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
                )}

                <div className="mushaf-flow-text font-quran" style={{ fontSize: `${preferences.arabicFontSize}px` }}>
                  {displayedVerses.map((v) => {
                    const isThisPlaying =
                      isPlaying && playbackMode === 'ayah' && playingSurah === v.surah && playingAyah === v.ayah.n;
                    const cleanArabic = stripBismillahPrefix(v.surah, v.ayah.n, v.ayah.t);
                    return (
                      <span
                        key={`${v.surah}:${v.ayah.n}`}
                        id={`ayah-${v.surah}-${v.ayah.n}`}
                        className={`mushaf-flow-ayah ${isThisPlaying ? 'playing' : ''}`}
                        onClick={() => {
                          markReadPosition(v.surah, v.ayah.n, v.ayah.p, v.ayah.j, true);
                          playAyah(v.surah, v.ayah.n);
                        }}
                        title={`Tap to play ${v.surahNameEn} ${v.surah}:${v.ayah.n}`}
                      >
                        {cleanArabic}
                        <span className="ayah-end-mark">﴿{toArabicIndicDigits(v.ayah.n)}﴾</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {displayedVerses.map((v) => {
                  const sMeta = meta?.surahs[v.surah - 1];
                  const refId = `${v.surah}:${v.ayah.n}`;
                  const isBookmarked = bookmarks.some((b) => b.kind === 'ayah' && b.refId === refId);
                  const isThisPlaying =
                    isPlaying && playbackMode === 'ayah' && playingSurah === v.surah && playingAyah === v.ayah.n;
                  const showTafsir = openTafsirKey === refId;
                  const tafsirEntry = tafsirCache[`${preferences.tafsirEdition}:${v.surah}`];
                  const tafsirText = tafsirEntry?.ayahs?.[String(v.ayah.n)];
                  const cleanArabic = stripBismillahPrefix(v.surah, v.ayah.n, v.ayah.t);

                  return (
                    <React.Fragment key={refId}>
                      {v.showSurahHeader && sMeta && (
                        <div style={{ marginTop: 8 }}>
                          <div className="mushaf-surah-banner">
                            <div className="font-arabic" style={{ fontSize: '1.9rem', color: 'var(--gold-400)' }}>
                              {sMeta.name}
                            </div>
                            <div style={{ fontSize: '0.96rem', fontWeight: 600 }}>
                              {sMeta.number}. {sMeta.englishName} — {sMeta.englishNameTranslation}
                            </div>
                            <div style={{ fontSize: '0.78rem', opacity: 0.82, marginTop: 3 }}>
                              {sMeta.revelationType} • {sMeta.ayahCount} Ayahs • Para {sMeta.juzs.join(', ')} • Manzil {v.ayah.m} • Page {sMeta.startPage}
                            </div>
                          </div>
                          {v.surah !== 1 && v.surah !== 9 && v.ayah.n === 1 && (
                            <div className="mushaf-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
                          )}
                        </div>
                      )}

                      <div id={`ayah-${v.surah}-${v.ayah.n}`} className={`ayah-card ${isThisPlaying ? 'playing' : ''}`}>
                        <div className="ayah-card-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className="ayah-badge">{refId}</span>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              Para {v.ayah.j} • Manzil {v.ayah.m} • p.{v.ayah.p}
                              {v.ayah.s === 1 ? ' • ۩ Sajda' : ''}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              className="btn btn-sm"
                              onClick={() => (isThisPlaying ? togglePlayPause() : playAyah(v.surah, v.ayah.n))}
                              aria-label={`Play Ayah ${refId}`}
                            >
                              {isThisPlaying ? <Pause size={13} /> : <Play size={13} />}
                              <span>{isThisPlaying ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'سنیں' : 'Play'}</span>
                            </button>
                            <button className="btn btn-sm" onClick={() => handleToggleTafsir(v.surah, v.ayah.n)}>
                              <FileText size={13} /> {isUr ? 'تفسیر' : 'Tafseer'}
                            </button>
                            <button
                              className="btn btn-sm"
                              style={isBookmarked ? { borderColor: 'var(--gold-500)', color: 'var(--gold-600)' } : undefined}
                              onClick={() => {
                                const added = toggleBookmark({
                                  kind: 'ayah',
                                  surahNumber: v.surah,
                                  ayahNumber: v.ayah.n,
                                  refId,
                                  title: `${v.surahNameEn} ${refId}`,
                                  note: v.translation.slice(0, 120),
                                });
                                showToast(
                                  added
                                    ? isUr
                                      ? 'بک مارک محفوظ ہو گیا'
                                      : `Bookmarked ${v.surahNameEn} ${refId}`
                                    : isUr
                                    ? 'بک مارک ہٹا دیا گیا'
                                    : 'Bookmark removed'
                                );
                              }}
                              aria-label="Bookmark Ayah"
                            >
                              <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              className="btn btn-sm"
                              onClick={() => {
                                markReadPosition(v.surah, v.ayah.n, v.ayah.p, v.ayah.j, true);
                                showToast(
                                  isUr
                                    ? `آخری تلاوت محفوظ: ${refId}`
                                    : `Saved reading position at ${v.surahNameEn} ${refId}`
                                );
                              }}
                              title="Mark as Last Read & log daily progress"
                            >
                              <CheckCircle2 size={13} />
                            </button>
                            <button className="btn btn-sm" onClick={() => handleShareAyah(v)} aria-label="Share Ayah">
                              <Share2 size={13} />
                            </button>
                          </div>
                        </div>

                        {preferences.readingMode !== 'translation-only' && (
                          <div
                            className="font-quran"
                            style={{ fontSize: `${preferences.arabicFontSize}px`, textAlign: 'right', marginBottom: 12 }}
                          >
                            {cleanArabic}
                            <span className="ayah-end-mark">﴿{toArabicIndicDigits(v.ayah.n)}﴾</span>
                          </div>
                        )}

                        {preferences.readingMode !== 'arabic-only' && (
                          <div
                            className={`ayah-translation-text ${activeTranslationInfo.rtl ? 'font-urdu' : ''}`}
                            style={{
                              fontSize: activeTranslationInfo.rtl ? `${preferences.urduFontSize}px` : '0.96rem',
                              textAlign: activeTranslationInfo.rtl ? 'right' : 'left',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {v.translation}
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: 'var(--text-muted)',
                                marginTop: 4,
                                fontFamily: 'var(--font-ui)',
                                direction: 'ltr',
                                textAlign: activeTranslationInfo.rtl ? 'right' : 'left',
                              }}
                            >
                              — {activeTranslationInfo.nameEn}
                            </div>
                          </div>
                        )}

                        {showTafsir && (
                          <div className="tafsir-drawer-box">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                              <strong style={{ fontSize: '0.86rem', color: 'var(--emerald-700)' }}>
                                {isUr ? 'مستند تفسیر' : 'Authentic Tafseer'} — {v.surahNameEn} {refId}
                              </strong>
                              <select
                                className="select"
                                style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem' }}
                                value={preferences.tafsirEdition}
                                onChange={(e) => handleTafsirEditionChange(e.target.value as TafsirEdition)}
                              >
                                {TAFSIR_EDITIONS.map((te) => (
                                  <option key={te.id} value={te.id}>
                                    {isUr ? te.nameUr : te.nameEn}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {tafsirLoading ? (
                              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading Tafseer...</p>
                            ) : tafsirEntry?.error ? (
                              <p style={{ margin: 0, fontSize: '0.85rem', color: '#d97706' }}>{tafsirEntry.error}</p>
                            ) : tafsirText ? (
                              <>
                                <div
                                  className={activeTafsirInfo.rtl ? 'font-urdu' : undefined}
                                  style={{
                                    fontSize: activeTafsirInfo.rtl ? '1.05rem' : '0.9rem',
                                    textAlign: activeTafsirInfo.rtl ? 'right' : 'left',
                                    whiteSpace: 'pre-line',
                                    color: 'var(--text-primary)',
                                  }}
                                >
                                  {tafsirText}
                                </div>
                                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 8 }}>
                                  Source: {activeTafsirInfo.nameEn} ({tafsirEntry.source === 'offline-bundle' ? 'Bundled Offline' : tafsirEntry.source === 'cached' ? 'Cached Locally' : 'Quran.com / jsDelivr Tafsir API'})
                                </div>
                              </>
                            ) : (
                              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                                This Tafseer groups commentary with an adjacent Ayah in this passage. Try checking the previous Ayah or switching Tafseer edition above.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
