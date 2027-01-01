import React from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Calculator,
  Calendar,
  Clock,
  Compass,
  Download,
  GraduationCap,
  Headphones,
  Heart,
  MoonStar,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  User,
} from 'lucide-react';
import { BrandFooter } from '../components/BrandFooter';
import { useApp } from '../context/AppContext';
import type { ToolView } from '../types';
import { AccountSyncView, PrivacyAndSourcesView } from './AccountAndSettings';
import { AdhanLibraryPage } from './AdhanLibraryPage';
import { AjmalTilawatPage } from './AjmalTilawatPage';
import { AudioPage } from './AudioPage';
import { ManzilView } from './ManzilPage';
import { HijriCalendarView, PrayerTimesView, QiblaCompassView } from './PrayerQiblaViews';
import { RoohEQuranPage } from './RoohEQuranPage';
import {
  AsmaUlHusnaView,
  BookmarksAndHistoryView,
  DuasAndAzkarView,
  KnowledgeAndHadithView,
  RamadanTrackerView,
  SpecialSurahsView,
  TasbeehView,
  WuduSalahGuideView,
  ZakatCalculatorView,
} from './WorshipToolViews';

const TOOL_ITEMS: Array<{
  view: ToolView;
  titleEn: string;
  titleUr: string;
  descEn: string;
  descUr: string;
  icon: React.ReactNode;
}> = [
  {
    view: 'adhan',
    titleEn: 'Adhan Library (Makkah • Madinah • PK)',
    titleUr: 'اذان لائبریری (مکہ • مدینہ • پاکستان)',
    descEn: 'Full-length Makkah, Madinah & Pakistani muezzins with per-prayer automation',
    descUr: 'مکہ، مدینہ اور پاکستان کے مستند مؤذنین کی مکمل اذانیں اور نماز الرٹس',
    icon: <Clock size={21} />,
  },
  {
    view: 'rooh',
    titleEn: 'Rooh-e-Quran — Reciters',
    titleUr: 'روحِ قرآن (قراء کرام)',
    descEn: 'Makkah, Madinah, Pakistani & International verified Qaris',
    descUr: 'مکہ، مدینہ، پاکستان اور عالمی قراء کرام کی مستند تلاوتیں',
    icon: <Headphones size={21} />,
  },
  {
    view: 'ajmal',
    titleEn: 'Ajmal-ut-Tilawat (Special)',
    titleUr: 'اجمل التلاوات (منتخب سورتیں)',
    descEn: 'Heart-touching Ar-Rahman, Yaseen, Mulk, Kahf, Maryam & more',
    descUr: 'الرحمٰن، یٰس، الملک، المزمل، الواقعہ، الکہف اور مریم کی خاص تلاوتیں',
    icon: <Sparkles size={21} />,
  },
  {
    view: 'manzil',
    titleEn: 'Manzil — All 7 Divisions',
    titleUr: 'منزل (مکمل ۷ منازل)',
    descEn: 'Complete 7-day Quran Manzil divisions with Arabic, Urdu & Audio',
    descUr: 'قرآنِ پاک کی تمام ۷ مستند منازل ترجمہ اور آڈیو کے ساتھ',
    icon: <ShieldCheck size={21} />,
  },
  {
    view: 'prayer',
    titleEn: 'Prayer Times & Adhan',
    titleUr: 'اوقاتِ نماز اور اذان',
    descEn: '5 daily prayers, Adhan audio, Asr methods & community preferences',
    descUr: 'پانچ نمازیں، اذان آڈیو اور اوقاتِ نماز کی ترتیبات',
    icon: <Clock size={21} />,
  },
  {
    view: 'qibla',
    titleEn: 'Qibla Compass',
    titleUr: 'قبلہ نما کمپاس',
    descEn: 'Live sensor compass, bearing & distance to Makkah',
    descUr: 'خانہ کعبہ کی سمت اور فاصلہ',
    icon: <Compass size={21} />,
  },
  {
    view: 'calendar',
    titleEn: 'Hijri & Ramadan Calendar',
    titleUr: 'ہجری و رمضان کیلنڈر',
    descEn: 'Moon-sighting offset, Eid, Ashura, Hajj & Sehri/Iftar',
    descUr: 'ہجری تاریخ، عید، عاشورہ، حج اور سحر و افطار',
    icon: <Calendar size={21} />,
  },
  {
    view: 'special',
    titleEn: 'Special & Daily Surahs',
    titleUr: 'مقبول اور روزانہ سورتیں',
    descEn: 'Yaseen, Rahman, Mulk, Waqiah, Kahf, Ruqyah Manzil & 4 Quls',
    descUr: 'یٰس، الرحمٰن، الملک، الکہف، منزل، چاروں قل',
    icon: <Sparkles size={21} />,
  },
  {
    view: 'tasbeeh',
    titleEn: 'Digital Tasbeeh',
    titleUr: 'ڈیجیٹل تسبیح',
    descEn: 'Vibration feedback, presets & custom Dhikr counters',
    descUr: 'وائبریشن اور کسٹم ذکر کاؤنٹر',
    icon: <Heart size={21} />,
  },
  {
    view: 'asma',
    titleEn: 'Asma-ul-Husna (99 Names)',
    titleUr: 'اسماء الحسنیٰ (۹۹ نام)',
    descEn: 'All 99 Names of Allah with Urdu & English meanings',
    descUr: 'اللہ کے ۹۹ نام اردو اور انگریزی معانی کے ساتھ',
    icon: <Star size={21} />,
  },
  {
    view: 'duas',
    titleEn: 'Azkar & Masnoon Duas',
    titleUr: 'صبح و شام کے اذکار اور دعائیں',
    descEn: 'Morning/evening Azkar & daily sourced Masnoon Duas',
    descUr: 'مستند صبح و شام کے اذکار اور مسنون دعائیں',
    icon: <BookOpen size={21} />,
  },
  {
    view: 'guide',
    titleEn: 'Wudu & Salah Guide',
    titleUr: 'وضو اور نماز سیکھنے کی گائیڈ',
    descEn: 'Step-by-step ablution & prayer educational guide',
    descUr: 'وضو اور نماز کا مرحلہ وار مستند طریقہ',
    icon: <GraduationCap size={21} />,
  },
  {
    view: 'zakat',
    titleEn: 'Zakat Calculator',
    titleUr: 'زکوٰۃ کیلکولیٹر',
    descEn: 'Gold/Silver Nisab calculator with clear assumptions',
    descUr: 'سونا و چاندی نصاب کے ساتھ زکوٰۃ کا حساب',
    icon: <Calculator size={21} />,
  },
  {
    view: 'ramadan',
    titleEn: 'Ramadan Tracker',
    titleUr: 'رمضان عبادت ٹریکر',
    descEn: 'Track 30 days of fasting, Taraweeh, Quran & charity',
    descUr: 'روزے، تراویح، قرآن اور صدقہ کا ۳۰ روزہ ریکارڈ',
    icon: <MoonStar size={21} />,
  },
  {
    view: 'knowledge',
    titleEn: 'Daily Hadith & Knowledge',
    titleUr: 'احادیث اور اسلامی معلومات',
    descEn: 'Sourced Hadiths & foundational Islamic learning',
    descUr: 'صحیح احادیث اور اسلامی تعلیمات',
    icon: <BookOpen size={21} />,
  },
  {
    view: 'bookmarks',
    titleEn: 'Bookmarks & History',
    titleUr: 'بک مارکس اور تلاوت ہسٹری',
    descEn: 'Saved Ayahs, favorite Duas & reading history',
    descUr: 'محفوظ آیات، دعائیں اور پچھلی تلاوت',
    icon: <Bookmark size={21} />,
  },
  {
    view: 'downloads',
    titleEn: 'Offline Downloads',
    titleUr: 'آف لائن ڈاؤن لوڈ منیجر',
    descEn: 'Manage downloaded Surah MP3s and storage usage',
    descUr: 'محفوظ کردہ تلاوتیں اور اسٹوریج منیجر',
    icon: <Download size={21} />,
  },
  {
    view: 'account',
    titleEn: 'Account & Cloud Sync',
    titleUr: 'اکاؤنٹ اور کلاؤڈ سنک',
    descEn: 'Optional Email/Password login & Guest Mode',
    descUr: 'اختیاری لاگ ان اور ڈیٹا سنکرونائزیشن',
    icon: <User size={21} />,
  },
  {
    view: 'privacy',
    titleEn: 'Privacy & Content Sources',
    titleUr: 'پرائیویسی اور مستند ذرائع',
    descEn: 'Privacy policy & verified Quran/audio attributions',
    descUr: 'پرائیویسی پالیسی اور مستند حوالہ جات',
    icon: <Shield size={21} />,
  },
];

export function ToolsPage() {
  const { toolView, setToolView, navigateBack, preferences } = useApp();
  const isUr = preferences.language === 'ur';

  if (toolView === 'downloads') {
    return (
      <div>
        <div className="page-container" style={{ paddingBottom: 0 }}>
          <button id="btn-tools-back" className="btn btn-sm" onClick={navigateBack}>
            <ArrowLeft size={15} /> {isUr ? 'واپس' : 'Back'}
          </button>
        </div>
        <AudioPage initialSection="downloads" />
      </div>
    );
  }

  const activeMeta = TOOL_ITEMS.find((t) => t.view === toolView);

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toolView === 'hub' ? (
        <>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem' }}>
              {isUr ? 'اسلامی ٹولز اور روزانہ عبادات' : 'Islamic Tools & Daily Worship'}
            </h1>
            <p className="section-subtitle">
              {isUr
                ? 'منزل، نماز، قبلہ، ہجری کیلنڈر، تسبیح، اسماء الحسنیٰ، دعائیں، زکوٰۃ، رمضان اور مستند علم'
                : 'Manzil, Prayer Times, Adhan, Qibla, Hijri Calendar, Tasbeeh, Asma-ul-Husna, Duas, Zakat, Ramadan & Guides'}
            </p>
          </div>

          <div className="grid-3">
            {TOOL_ITEMS.map((item) => (
              <button
                key={item.view}
                id={`tool-card-${item.view}`}
                className="tool-tile"
                onClick={() => setToolView(item.view)}
              >
                <div className="tool-icon-wrap">{item.icon}</div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                  {isUr ? item.titleUr : item.titleEn}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {isUr ? item.descUr : item.descEn}
                </div>
              </button>
            ))}
          </div>

          <BrandFooter />
        </>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button id="btn-tools-back" className="btn btn-sm" onClick={navigateBack}>
              <ArrowLeft size={15} /> {isUr ? 'واپس' : 'Back'}
            </button>
            <h1 style={{ margin: 0, fontSize: '1.3rem' }}>
              {activeMeta ? (isUr ? activeMeta.titleUr : activeMeta.titleEn) : 'Islamic Tool'}
            </h1>
          </div>

          {toolView === 'adhan' && <AdhanLibraryPage />}
          {toolView === 'rooh' && <RoohEQuranPage />}
          {toolView === 'ajmal' && <AjmalTilawatPage />}
          {toolView === 'manzil' && <ManzilView />}
          {toolView === 'prayer' && <PrayerTimesView />}
          {toolView === 'qibla' && <QiblaCompassView />}
          {toolView === 'calendar' && <HijriCalendarView />}
          {toolView === 'special' && <SpecialSurahsView />}
          {toolView === 'tasbeeh' && <TasbeehView />}
          {toolView === 'asma' && <AsmaUlHusnaView />}
          {toolView === 'duas' && <DuasAndAzkarView />}
          {toolView === 'guide' && <WuduSalahGuideView />}
          {toolView === 'zakat' && <ZakatCalculatorView />}
          {toolView === 'ramadan' && <RamadanTrackerView />}
          {toolView === 'knowledge' && <KnowledgeAndHadithView />}
          {toolView === 'bookmarks' && <BookmarksAndHistoryView />}
          {toolView === 'account' && <AccountSyncView />}
          {toolView === 'privacy' && <PrivacyAndSourcesView />}
        </>
      )}
    </div>
  );
}
