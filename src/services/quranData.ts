import { openDB } from 'idb';
import type { AyahRecord, Mushaf15LineDataset, QuranMeta, TafsirEdition, TranslationEdition } from '../types';

const DB_NAME = 'noor-e-tilawat-cache';
const DB_VERSION = 1;

let metaPromise: Promise<QuranMeta> | null = null;
let uthmaniPromise: Promise<Record<string, AyahRecord[]>> | null = null;
let mushaf15Promise: Promise<Mushaf15LineDataset> | null = null;
const translationPromises = new Map<TranslationEdition, Promise<Record<string, string[]>>>();
let coreTafsirPromise: Promise<Record<string, Record<string, string>>> | null = null;
const runtimeTafsirCache = new Map<string, Record<string, string>>();

async function getCacheDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('tafsir')) {
        db.createObjectStore('tafsir');
      }
      if (!db.objectStoreNames.contains('audio')) {
        db.createObjectStore('audio');
      }
      if (!db.objectStoreNames.contains('audioMeta')) {
        db.createObjectStore('audioMeta', { keyPath: 'id' });
      }
    },
  });
}

export const TRANSLATION_EDITIONS: Array<{
  id: TranslationEdition;
  nameEn: string;
  nameUr: string;
  author: string;
  file: string;
  rtl: boolean;
}> = [
  {
    id: 'ur.jalandhry',
    nameEn: 'Fateh Muhammad Jalandhry (Urdu)',
    nameUr: 'فتح محمد جالندھری (اردو)',
    author: 'Maulana Fateh Muhammad Jalandhry',
    file: '/data/trans-ur-jalandhry.json',
    rtl: true,
  },
  {
    id: 'ur.junagarhi',
    nameEn: 'Maulana Muhammad Junagarhi (Urdu)',
    nameUr: 'مولانا محمد جوناگڑھی (اردو)',
    author: 'Maulana Muhammad Junagarhi',
    file: '/data/trans-ur-junagarhi.json',
    rtl: true,
  },
  {
    id: 'ur.kanzuliman',
    nameEn: 'Kanz ul Iman — Ahmed Raza Khan (Urdu)',
    nameUr: 'کنز الایمان — امام احمد رضا خان (اردو)',
    author: 'Imam Ahmed Raza Khan',
    file: '/data/trans-ur-kanzuliman.json',
    rtl: true,
  },
  {
    id: 'en.sahih',
    nameEn: 'Sahih International (English)',
    nameUr: 'صحیح انٹرنیشنل (انگریزی)',
    author: 'Saheeh International',
    file: '/data/trans-en-sahih.json',
    rtl: false,
  },
];

export const TAFSIR_EDITIONS: Array<{
  id: TafsirEdition;
  nameEn: string;
  nameUr: string;
  author: string;
  rtl: boolean;
}> = [
  {
    id: 'ur-tafseer-ibn-e-kaseer',
    nameEn: 'Tafsir Ibn Kathir (Urdu)',
    nameUr: 'تفسیر ابنِ کثیر (اردو)',
    author: 'Hafiz Ibn Kathir',
    rtl: true,
  },
  {
    id: 'ur-tafsir-bayan-ul-quran',
    nameEn: 'Tafsir Bayan ul Quran — Dr. Israr Ahmad (Urdu)',
    nameUr: 'تفسیر بیان القرآن — ڈاکٹر اسرار احمد (اردو)',
    author: 'Dr. Israr Ahmad',
    rtl: true,
  },
  {
    id: 'en-tafisr-ibn-kathir',
    nameEn: 'Tafsir Ibn Kathir Abridged (English)',
    nameUr: 'تفسیر ابنِ کثیر (انگریزی)',
    author: 'Hafiz Ibn Kathir',
    rtl: false,
  },
];

export function loadQuranMeta(): Promise<QuranMeta> {
  if (!metaPromise) {
    metaPromise = fetch('/data/quran-meta.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load Quran metadata');
      return r.json();
    });
  }
  return metaPromise;
}

export function loadQuranUthmani(): Promise<Record<string, AyahRecord[]>> {
  if (!uthmaniPromise) {
    uthmaniPromise = fetch('/data/quran-uthmani.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load Uthmani Quran text');
      return r.json();
    });
  }
  return uthmaniPromise;
}

export function loadMushaf15Line(): Promise<Mushaf15LineDataset> {
  if (!mushaf15Promise) {
    mushaf15Promise = fetch('/data/mushaf-15line.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load 15-Line Madinah Mushaf dataset');
      return r.json();
    });
  }
  return mushaf15Promise;
}

export function loadTranslation(edition: TranslationEdition): Promise<Record<string, string[]>> {
  const existing = translationPromises.get(edition);
  if (existing) return existing;
  const info = TRANSLATION_EDITIONS.find((t) => t.id === edition) || TRANSLATION_EDITIONS[0];
  const p = fetch(info.file).then((r) => {
    if (!r.ok) throw new Error(`Failed to load translation ${edition}`);
    return r.json();
  });
  translationPromises.set(edition, p);
  return p;
}

async function loadCoreUrduTafsir(): Promise<Record<string, Record<string, string>>> {
  if (!coreTafsirPromise) {
    coreTafsirPromise = fetch('/data/tafsir/ur-ibn-kathir-core.json')
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return coreTafsirPromise;
}

export async function loadSurahTafsir(
  edition: TafsirEdition,
  surahNumber: number
): Promise<{ ayahs: Record<string, string>; source: 'offline-bundle' | 'cached' | 'online'; error?: string }> {
  const cacheKey = `${edition}:${surahNumber}`;
  const inMem = runtimeTafsirCache.get(cacheKey);
  if (inMem) return { ayahs: inMem, source: 'cached' };

  // 1. Check bundled offline Urdu Tafsir Ibn Kathir first
  if (edition === 'ur-tafseer-ibn-e-kaseer') {
    const core = await loadCoreUrduTafsir();
    if (core[String(surahNumber)]) {
      runtimeTafsirCache.set(cacheKey, core[String(surahNumber)]);
      return { ayahs: core[String(surahNumber)], source: 'offline-bundle' };
    }
  }

  // 2. Check IndexedDB cached Tafsir
  try {
    const db = await getCacheDb();
    const cached = (await db.get('tafsir', cacheKey)) as Record<string, string> | undefined;
    if (cached && Object.keys(cached).length > 0) {
      runtimeTafsirCache.set(cacheKey, cached);
      return { ayahs: cached, source: 'cached' };
    }
  } catch {
    // IndexedDB unavailable in private contexts
  }

  // 3. Fetch live from verified jsDelivr mirror of Quran.com Tafsir API
  try {
    const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${edition}/${surahNumber}.json`;
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const raw = await resp.json();
    const ayahsArray: Array<{ ayah: number; text: string }> = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.ayahs)
      ? raw.ayahs
      : [];
    const mapped: Record<string, string> = {};
    for (const item of ayahsArray) {
      if (item && typeof item.ayah === 'number' && typeof item.text === 'string') {
        mapped[String(item.ayah)] = item.text.replace(/<[^>]+>/g, '').trim();
      }
    }
    runtimeTafsirCache.set(cacheKey, mapped);
    try {
      const db = await getCacheDb();
      await db.put('tafsir', mapped, cacheKey);
    } catch {
      // Ignore cache write errors
    }
    return { ayahs: mapped, source: 'online' };
  } catch (err) {
    return {
      ayahs: {},
      source: 'online',
      error:
        err instanceof Error
          ? `Unable to load online Tafseer (${err.message}). Connect to the internet to cache this Surah's Tafseer.`
          : 'Unable to load online Tafseer while offline.',
    };
  }
}

export function stripBismillahPrefix(surahNumber: number, ayahNumber: number, text: string): string {
  // For Surahs other than Al-Fatihah (1) and At-Tawbah (9), the first ayah from Tanzil Uthmani
  // begins with Bismillah; when we render an ornate Bismillah banner above the surah, we strip
  // the leading Bismillah only if it is cleanly followed by the verse text so text is never duplicated.
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) return text;
  const bismillahVariants = [
    'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ',
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ',
  ];
  for (const b of bismillahVariants) {
    if (text.startsWith(b) && text.length > b.length + 2) {
      return text.slice(b.length).trim();
    }
  }
  return text;
}

export function toArabicIndicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}
