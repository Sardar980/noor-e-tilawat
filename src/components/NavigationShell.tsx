import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Calendar,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Headphones,
  Home,
  Maximize2,
  Menu,
  Moon,
  Pause,
  Play,
  Settings,
  Shield,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  User,
  Volume2,
  Wifi,
  WifiOff,
  X,
  Grid2x2,
  Clock,
  Heart,
  Layers,
} from 'lucide-react';
import { FullScreenAudioPlayer } from './FullScreenAudioPlayer';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { getReciterById } from '../data/reciters';
import type { AppTab, ToolView } from '../types';

export function NavigationShell({ children }: { children: React.ReactNode }) {
  const {
    meta,
    activeTab,
    setActiveTab,
    toolView,
    quranViewMode,
    canGoBack,
    navigateBack,
    openTool,
    openQuran,
    lastRead,
    drawerOpen,
    setDrawerOpen,
    preferences,
    updatePreferences,
    isOnline,
    user,
    syncStatus,
    toast,
  } = useApp();

  const isImmersiveMushaf = activeTab === 'quran' && quranViewMode === 'mushaf';
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);

  const {
    hasActiveTrack,
    isPlaying,
    isLoading,
    surah,
    ayah,
    playbackMode,
    reciterId,
    togglePlayPause,
    nextTrack,
    prevTrack,
    stopAudio,
    isPlayingUrduTrack,
  } = useAudio();

  const isUr = preferences.language === 'ur';
  const reciter = getReciterById(reciterId);
  const currentSurahMeta = meta?.surahs[surah - 1];

  const navItems: Array<{ id: AppTab; labelEn: string; labelUr: string; icon: React.ReactNode }> = [
    { id: 'home', labelEn: 'Home', labelUr: 'ہوم', icon: <Home size={20} /> },
    { id: 'quran', labelEn: 'Quran', labelUr: 'قرآن', icon: <BookOpen size={20} /> },
    { id: 'audio', labelEn: 'Audio', labelUr: 'تلاوت', icon: <Headphones size={20} /> },
    { id: 'tools', labelEn: 'Islamic Tools', labelUr: 'اسلامی ٹولز', icon: <Grid2x2 size={20} /> },
    { id: 'settings', labelEn: 'Settings', labelUr: 'ترتیبات', icon: <Settings size={20} /> },
  ];

  const drawerShortcuts: Array<{
    labelEn: string;
    labelUr: string;
    icon: React.ReactNode;
    active?: boolean;
    onClick: () => void;
  }> = [
    {
      labelEn: '15-Line Madani Mushaf',
      labelUr: 'مکمل ۱۵ سطری مدنی مصحف',
      icon: <BookOpen size={17} />,
      onClick: () => openQuran({ surah: lastRead.surah || 1, page: lastRead.page || 1, mode: 'mushaf' }),
    },
    {
      labelEn: 'Adhan Library (Makkah • Madinah • PK)',
      labelUr: 'اذان لائبریری (مکہ • مدینہ • پاکستان)',
      icon: <Volume2 size={17} />,
      active: activeTab === 'tools' && toolView === 'adhan',
      onClick: () => openTool('adhan'),
    },
    {
      labelEn: 'Manzil — 7 Divisions',
      labelUr: 'منزل (۷ منازل)',
      icon: <ShieldCheck size={17} />,
      active: activeTab === 'tools' && toolView === 'manzil',
      onClick: () => openTool('manzil'),
    },
    {
      labelEn: 'Rooh-e-Quran (25 Qaris)',
      labelUr: 'روحِ قرآن (قراء کرام)',
      icon: <Headphones size={17} />,
      active: activeTab === 'tools' && toolView === 'rooh',
      onClick: () => openTool('rooh'),
    },
    {
      labelEn: 'Ajmal-ut-Tilawat (Special)',
      labelUr: 'اجمل التلاوات (منتخب تلاوتیں)',
      icon: <Sparkles size={17} />,
      active: activeTab === 'tools' && toolView === 'ajmal',
      onClick: () => openTool('ajmal'),
    },
    {
      labelEn: 'Surah Index (114)',
      labelUr: 'فہرستِ سورتیں (۱۱۴)',
      icon: <BookOpen size={17} />,
      onClick: () => openQuran({ surah: 1, mode: 'surah' }),
    },
    {
      labelEn: 'Para / Juz Index (30)',
      labelUr: 'فہرستِ پارے (۳۰)',
      icon: <Layers size={17} />,
      onClick: () => openQuran({ surah: 1, mode: 'juz', juz: 1 }),
    },
    {
      labelEn: 'Special & Daily Surahs',
      labelUr: 'منتخب اور روزانہ سورتیں',
      icon: <Sparkles size={17} />,
      active: activeTab === 'tools' && toolView === 'special',
      onClick: () => openTool('special'),
    },
    {
      labelEn: 'Reciters & Audio Player',
      labelUr: 'قراء اور آڈیو تلاوت',
      icon: <Volume2 size={17} />,
      active: activeTab === 'audio',
      onClick: () => {
        setActiveTab('audio');
        setDrawerOpen(false);
      },
    },
    {
      labelEn: 'Offline Downloads',
      labelUr: 'آف لائن ڈاؤن لوڈز',
      icon: <Download size={17} />,
      active: activeTab === 'tools' && toolView === 'downloads',
      onClick: () => openTool('downloads'),
    },
    {
      labelEn: 'Bookmarks & History',
      labelUr: 'بک مارکس اور تاریخچہ',
      icon: <Bookmark size={17} />,
      active: activeTab === 'tools' && toolView === 'bookmarks',
      onClick: () => openTool('bookmarks'),
    },
    {
      labelEn: 'Prayer Times & Adhan',
      labelUr: 'اوقاتِ نماز اور اذان',
      icon: <Clock size={17} />,
      active: activeTab === 'tools' && toolView === 'prayer',
      onClick: () => openTool('prayer'),
    },
    {
      labelEn: 'Qibla Compass',
      labelUr: 'قبلہ نما کمپاس',
      icon: <Compass size={17} />,
      active: activeTab === 'tools' && toolView === 'qibla',
      onClick: () => openTool('qibla'),
    },
    {
      labelEn: 'Hijri & Ramadan Calendar',
      labelUr: 'ہجری اور رمضان کیلنڈر',
      icon: <Calendar size={17} />,
      active: activeTab === 'tools' && toolView === 'calendar',
      onClick: () => openTool('calendar'),
    },
    {
      labelEn: 'Tasbeeh & Azkar',
      labelUr: 'تسبیح اور اذکار',
      icon: <Heart size={17} />,
      active: activeTab === 'tools' && toolView === 'tasbeeh',
      onClick: () => openTool('tasbeeh'),
    },
    {
      labelEn: 'Account & Cloud Sync',
      labelUr: 'اکاؤنٹ اور کلاؤڈ سنک',
      icon: <User size={17} />,
      active: activeTab === 'tools' && toolView === 'account',
      onClick: () => openTool('account'),
    },
    {
      labelEn: 'Privacy & Sources',
      labelUr: 'پرائیویسی اور مستند ذرائع',
      icon: <Shield size={17} />,
      active: activeTab === 'tools' && toolView === 'privacy',
      onClick: () => openTool('privacy'),
    },
  ];

  const renderSidebarInner = (isMobileDrawer = false) => (
    <>
      <div className="sidebar-brand">
        <img src="/assets/icon-192.png" alt="Noor-e-Tilawat Logo" className="sidebar-logo" />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="sidebar-title-ur">نورِ تلاوت</div>
          <div className="sidebar-title-en">NOOR-E-TILAWAT</div>
        </div>
        {isMobileDrawer && (
          <button
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#faf5e8', borderColor: 'rgba(223,192,113,0.28)' }}
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="sidebar-section-label">{isUr ? 'بنیادی مینیو' : 'Primary Navigation'}</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`sidebar-btn ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(item.id);
              if (item.id === 'tools') openTool('hub');
              setDrawerOpen(false);
            }}
          >
            {item.icon}
            <span>{isUr ? item.labelUr : item.labelEn}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-section-label">{isUr ? 'فوری رسائی' : 'Quick Access'}</div>
      <nav className="sidebar-nav" aria-label="Quick access shortcuts">
        {drawerShortcuts.map((sc) => (
          <button
            key={sc.labelEn}
            className={`sidebar-btn ${sc.active ? 'active' : ''}`}
            onClick={sc.onClick}
          >
            {sc.icon}
            <span>{isUr ? sc.labelUr : sc.labelEn}</span>
          </button>
        ))}
      </nav>
    </>
  );

  return (
    <div className={`app-shell ${isImmersiveMushaf ? 'is-immersive-mushaf' : ''}`}>
      {/* Desktop Sidebar (hidden during pure full-screen Mushaf) */}
      {!isImmersiveMushaf && <aside className="desktop-sidebar">{renderSidebarInner(false)}</aside>}

      {/* Mobile Slide Drawer */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="drawer-panel">{renderSidebarInner(true)}</aside>
        </>
      )}

      {/* Main Content */}
      <div className={`main-viewport ${hasActiveTrack ? 'has-mini-player' : ''} ${isImmersiveMushaf ? 'immersive-viewport' : ''}`}>
        {!isImmersiveMushaf && (
        <header className="top-bar">
          <div className="top-bar-left">
            <button
              className="icon-btn mobile-only"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu drawer"
              id="btn-open-drawer"
            >
              <Menu size={19} />
            </button>
            {canGoBack && (
              <button
                id="btn-topbar-back"
                className="icon-btn"
                onClick={navigateBack}
                aria-label="Go back to previous screen"
                title="Back"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <div className="top-bar-brand-mobile mobile-only">
              <img src="/assets/icon-64.png" alt="Noor-e-Tilawat" />
              <div>
                <div className="font-urdu" style={{ fontSize: '0.95rem', lineHeight: 1.4, fontWeight: 700, color: 'var(--emerald-700)' }}>
                  نورِ تلاوت
                </div>
                <div style={{ fontSize: '0.64rem', letterSpacing: '0.12em', color: 'var(--text-muted)', fontWeight: 700 }}>
                  NOOR-E-TILAWAT
                </div>
              </div>
            </div>
            <div className="hide-xs" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className={`status-pill ${isOnline ? 'online' : 'offline'}`}>
                {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
                <span>{isOnline ? (isUr ? 'آن لائن' : 'Online') : isUr ? 'آف لائن' : 'Offline'}</span>
              </span>
              <button
                className="status-pill gold"
                onClick={() => openTool('account' as ToolView)}
                title="Account & Cloud Sync"
                style={{ cursor: 'pointer' }}
              >
                {user ? <Cloud size={13} /> : <CloudOff size={13} />}
                <span>
                  {user
                    ? syncStatus.state === 'syncing'
                      ? isUr
                        ? 'سنک ہو رہا ہے...'
                        : 'Syncing...'
                      : isUr
                      ? 'کلاؤڈ سنک فعال'
                      : 'Cloud Synced'
                    : isUr
                    ? 'مہمان موڈ'
                    : 'Guest Mode'}
                </span>
              </button>
            </div>
          </div>

          <div className="top-bar-actions">
            <button
              className="btn btn-sm"
              id="btn-toggle-lang"
              onClick={() => updatePreferences({ language: isUr ? 'en' : 'ur' })}
              title="Switch Urdu / English interface"
            >
              {isUr ? 'EN' : 'اردو'}
            </button>
            <button
              className="icon-btn"
              id="btn-toggle-theme"
              onClick={() => updatePreferences({ theme: preferences.theme === 'day' ? 'night' : 'day' })}
              aria-label="Toggle Day or Night reading mode"
              title="Day / Night Mode"
            >
              {preferences.theme === 'day' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </header>
        )}

        <main style={{ flex: 1 }}>{children}</main>
      </div>

      {/* Persistent Mini Audio Player */}
      {hasActiveTrack && (
        <div
          className={`mini-player ${isImmersiveMushaf ? 'mini-player-immersive' : ''}`}
          role="region"
          aria-label="Quran Audio Mini Player"
        >
          <div
            style={{ minWidth: 0, flex: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}
            onClick={() => setFullPlayerOpen(true)}
            title="Expand Full-Screen Quran Audio Player"
          >
            <img
              src="/assets/icon-64.png"
              alt=""
              style={{ width: 34, height: 34, borderRadius: 9, border: '1px solid rgba(226,194,115,0.45)', flexShrink: 0 }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentSurahMeta?.englishName || `Surah ${surah}`}
                {playbackMode === 'ayah' ? ` • Ayah ${ayah}` : ''}
                {isPlayingUrduTrack ? ' (Urdu Audio)' : ''}
              </div>
              <div style={{ fontSize: '0.73rem', color: 'rgba(246, 241, 228, 0.78)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {isLoading ? 'Loading audio...' : reciter.name}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              id="btn-expand-mini-player"
              className="icon-btn"
              style={{ width: 34, height: 34, background: 'rgba(255,255,255,0.1)', color: 'var(--gold-400)', borderColor: 'transparent' }}
              onClick={() => setFullPlayerOpen(true)}
              aria-label="Expand full screen player"
              title="Expand Player"
            >
              <Maximize2 size={15} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 34, height: 34, background: 'rgba(255,255,255,0.1)', color: '#faf5e8', borderColor: 'transparent' }}
              onClick={prevTrack}
              aria-label="Previous"
            >
              <SkipBack size={16} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 38, height: 38, background: 'var(--gold-500)', color: '#06241b', borderColor: 'transparent' }}
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button
              className="icon-btn"
              style={{ width: 34, height: 34, background: 'rgba(255,255,255,0.1)', color: '#faf5e8', borderColor: 'transparent' }}
              onClick={nextTrack}
              aria-label="Next"
            >
              <SkipForward size={16} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 30, height: 30, background: 'transparent', color: 'rgba(255,255,255,0.72)', borderColor: 'transparent' }}
              onClick={stopAudio}
              aria-label="Close mini player"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Expandable Full-Screen Quran Audio Player */}
      <FullScreenAudioPlayer open={fullPlayerOpen} onClose={() => setFullPlayerOpen(false)} />

      {/* Mobile Bottom Navigation (hidden in full-screen Mushaf so Mushaf fills the screen) */}
      {!isImmersiveMushaf && (
      <nav className="bottom-nav" aria-label="Bottom Navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            id={`nav-${item.id}`}
            className={`bottom-nav-btn ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(item.id);
              if (item.id === 'tools') openTool('hub');
            }}
          >
            {item.icon}
            <span>{isUr ? item.labelUr : item.labelEn}</span>
          </button>
        ))}
      </nav>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
