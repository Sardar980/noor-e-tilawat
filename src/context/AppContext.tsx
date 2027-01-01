import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { User } from '@supabase/supabase-js';
import { loadQuranMeta } from '../services/quranData';
import {
  exportAllBackupJson,
  hydrateNativeCriticalState,
  importBackupJson,
  loadBookmarks,
  loadHistory,
  loadLastRead,
  loadPreferences,
  loadRamadanTracker,
  loadReadingGoal,
  loadTasbeeh,
  saveJson,
  todayIsoDate,
} from '../services/storage';
import {
  getCurrentSession,
  isCloudConfigured,
  pullUserDataFromCloud,
  pushUserDataToCloud,
  signOutAccount,
  supabase,
} from '../services/supabaseClient';
import {
  fetchOpenMeteoWeather,
  reverseGeocodeLocation,
  type WeatherState,
} from '../services/weatherAndLocation';
import type {
  AppPreferences,
  AppTab,
  BookmarkItem,
  LastReadState,
  QuranMeta,
  RamadanDayLog,
  RamadanTrackerState,
  ReadingGoalState,
  ReadingHistoryItem,
  ReciterCategory,
  SyncStatus,
  TasbeehCounter,
  ToolView,
} from '../types';

export type QuranViewMode = 'mushaf' | 'surahs' | 'juzs' | 'manzil' | 'pages' | 'special' | 'reader';

export interface QuranNavTarget {
  surah: number;
  ayah?: number;
  mode?: 'mushaf' | 'surah' | 'juz' | 'manzil' | 'page' | 'special';
  juz?: number;
  manzil?: number;
  page?: number;
  specialId?: string;
  openInReader?: boolean;
  nonce?: number;
}

interface NavSnapshot {
  tab: AppTab;
  toolView: ToolView;
  quranViewMode: QuranViewMode;
}

interface AppContextValue {
  meta: QuranMeta | null;
  metaError: string | null;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  toolView: ToolView;
  setToolView: (view: ToolView) => void;
  quranViewMode: QuranViewMode;
  setQuranViewMode: (view: QuranViewMode) => void;
  roohCategory: ReciterCategory | 'all' | 'favorites';
  setRoohCategory: (cat: ReciterCategory | 'all' | 'favorites') => void;
  openRoohCategory: (cat: ReciterCategory | 'all' | 'favorites') => void;
  canGoBack: boolean;
  navigateBack: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  quranTarget: QuranNavTarget;
  openQuran: (target: QuranNavTarget) => void;
  openTool: (view: ToolView) => void;
  preferences: AppPreferences;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  toggleFavoriteAdhan: (adhanId: string) => void;
  lastRead: LastReadState;
  markReadPosition: (surah: number, ayah: number, page: number, juz: number, countAsProgress?: boolean) => void;
  readingGoal: ReadingGoalState;
  updateDailyTarget: (target: number) => void;
  bookmarks: BookmarkItem[];
  toggleBookmark: (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => boolean;
  addLabeledBookmark: (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => void;
  removeBookmark: (id: string) => void;
  history: ReadingHistoryItem[];
  clearHistory: () => void;
  tasbeeh: TasbeehCounter[];
  incrementTasbeeh: (key: string) => void;
  resetTasbeeh: (key: string) => void;
  addCustomTasbeeh: (titleEn: string, titleAr: string, targetCount: number) => void;
  deleteCustomTasbeeh: (key: string) => void;
  ramadan: RamadanTrackerState;
  updateRamadanDay: (day: number, patch: Partial<RamadanDayLog>) => void;
  isOnline: boolean;
  weather: WeatherState;
  refreshWeather: () => void;
  locating: boolean;
  detectMyLocation: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  // Auth & Cloud Sync
  user: User | null;
  authLoading: boolean;
  cloudConfigured: boolean;
  syncStatus: SyncStatus;
  syncNow: (direction?: 'push' | 'pull') => Promise<void>;
  handleSignOut: () => Promise<void>;
  exportBackup: () => string;
  importBackup: (rawJson: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [meta, setMeta] = useState<QuranMeta | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [activeTab, setActiveTabState] = useState<AppTab>('home');
  const [toolView, setToolViewState] = useState<ToolView>('hub');
  const [quranViewMode, setQuranViewModeState] = useState<QuranViewMode>('mushaf');
  const [roohCategory, setRoohCategory] = useState<ReciterCategory | 'all' | 'favorites'>('makkah');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Navigation history stack synced with Browser History & Android Hardware Back
  const navStackRef = useRef<NavSnapshot[]>([{ tab: 'home', toolView: 'hub', quranViewMode: 'mushaf' }]);
  const [stackDepth, setStackDepth] = useState(1);
  const lastExitPressRef = useRef<number>(0);

  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [lastRead, setLastRead] = useState<LastReadState>(() => loadLastRead());
  const [readingGoal, setReadingGoal] = useState<ReadingGoalState>(() => loadReadingGoal());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [history, setHistory] = useState<ReadingHistoryItem[]>(() => loadHistory());
  const [tasbeeh, setTasbeeh] = useState<TasbeehCounter[]>(() => loadTasbeeh());
  const [ramadan, setRamadan] = useState<RamadanTrackerState>(() => loadRamadanTracker());

  const [quranTarget, setQuranTarget] = useState<QuranNavTarget>(() => ({
    surah: loadLastRead().surah || 1,
    ayah: loadLastRead().ayah || 1,
    mode: 'surah',
  }));

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [weather, setWeather] = useState<WeatherState>({
    loading: false,
    data: null,
    unavailableReason: null,
  });
  const [locating, setLocating] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    state: 'guest',
    lastSyncedAt: null,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const pushNavState = useCallback((next: NavSnapshot) => {
    const cur = navStackRef.current[navStackRef.current.length - 1];
    if (
      cur &&
      cur.tab === next.tab &&
      cur.toolView === next.toolView &&
      cur.quranViewMode === next.quranViewMode
    ) {
      return;
    }
    const updated = [...navStackRef.current, next].slice(-30);
    navStackRef.current = updated;
    setStackDepth(updated.length);
    setActiveTabState(next.tab);
    setToolViewState(next.toolView);
    setQuranViewModeState(next.quranViewMode);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
    try {
      window.history.pushState({ ntNav: next, depth: updated.length }, '');
    } catch {
      // Ignore history restrictions in sandboxed iframes
    }
  }, []);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      const cur = navStackRef.current[navStackRef.current.length - 1] || {
        tab: 'home' as AppTab,
        toolView: 'hub' as ToolView,
        quranViewMode: 'mushaf' as QuranViewMode,
      };
      if (tab === 'quran') {
        const saved = stateRef.current.lastRead;
        setQuranTarget({
          surah: saved.surah || 1,
          ayah: saved.ayah || 1,
          page: saved.page || 1,
          juz: saved.juz || 1,
          mode: 'mushaf',
          nonce: Date.now(),
        });
      }
      pushNavState({
        tab,
        toolView: tab === 'tools' ? 'hub' : cur.toolView,
        quranViewMode: tab === 'quran' ? 'mushaf' : cur.quranViewMode,
      });
    },
    [pushNavState]
  );

  const setToolView = useCallback(
    (view: ToolView) => {
      const cur = navStackRef.current[navStackRef.current.length - 1] || {
        tab: 'tools' as AppTab,
        toolView: 'hub' as ToolView,
        quranViewMode: 'surahs' as QuranViewMode,
      };
      pushNavState({ tab: 'tools', toolView: view, quranViewMode: cur.quranViewMode });
    },
    [pushNavState]
  );

  const setQuranViewMode = useCallback(
    (view: QuranViewMode) => {
      const cur = navStackRef.current[navStackRef.current.length - 1] || {
        tab: 'quran' as AppTab,
        toolView: 'hub' as ToolView,
        quranViewMode: 'surahs' as QuranViewMode,
      };
      pushNavState({ tab: 'quran', toolView: cur.toolView, quranViewMode: view });
    },
    [pushNavState]
  );

  const popInternalNav = useCallback((): boolean => {
    if (drawerOpen) {
      setDrawerOpen(false);
      return true;
    }
    if (navStackRef.current.length > 1) {
      const nextStack = navStackRef.current.slice(0, -1);
      navStackRef.current = nextStack;
      setStackDepth(nextStack.length);
      const prev = nextStack[nextStack.length - 1];
      setActiveTabState(prev.tab);
      setToolViewState(prev.toolView);
      setQuranViewModeState(prev.quranViewMode);
      return true;
    }
    // Fallback if at root of a non-home tab
    if (activeTab !== 'home') {
      const homeSnap: NavSnapshot = { tab: 'home', toolView: 'hub', quranViewMode: 'surahs' };
      navStackRef.current = [homeSnap];
      setStackDepth(1);
      setActiveTabState('home');
      setToolViewState('hub');
      setQuranViewModeState('surahs');
      return true;
    }
    return false;
  }, [drawerOpen, activeTab]);

  const navigateBack = useCallback(() => {
    if (drawerOpen) {
      setDrawerOpen(false);
      return;
    }
    if (navStackRef.current.length > 1) {
      popInternalNav();
    } else if (activeTab !== 'home') {
      setActiveTabState('home');
      setToolViewState('hub');
    }
  }, [drawerOpen, popInternalNav, activeTab]);

  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;

  // Seed initial browser history entry strictly once on mount
  useEffect(() => {
    try {
      window.history.replaceState({ ntNav: navStackRef.current[0], depth: 1 }, '');
    } catch {
      // ignore
    }
  }, []);

  // Listen for Browser Back (`popstate`)
  useEffect(() => {
    const onPopState = (ev: PopStateEvent) => {
      if (drawerOpenRef.current) {
        setDrawerOpen(false);
        return;
      }
      const stateNav = ev.state?.ntNav as NavSnapshot | undefined;
      if (stateNav) {
        if (navStackRef.current.length > 1) {
          navStackRef.current = navStackRef.current.slice(0, -1);
          setStackDepth(navStackRef.current.length);
        }
        setActiveTabState(stateNav.tab);
        setToolViewState(stateNav.toolView);
        setQuranViewModeState(stateNav.quranViewMode);
      } else {
        popInternalNav();
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [popInternalNav]);

  // Android Hardware / System Gesture Back Button Listener
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('backButton', () => {
      const handled = popInternalNav();
      if (!handled) {
        const now = Date.now();
        if (now - lastExitPressRef.current < 2200) {
          CapApp.exitApp();
        } else {
          lastExitPressRef.current = now;
          showToast('Press Back again to exit Noor-e-Tilawat.');
        }
      }
    })
      .then((h) => {
        listenerHandle = h;
      })
      .catch(() => {});

    return () => {
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [popInternalNav, showToast]);

  // Load verified Quran metadata on mount
  useEffect(() => {
    loadQuranMeta()
      .then((m) => setMeta(m))
      .catch((err) => setMetaError(err instanceof Error ? err.message : 'Failed to load Quran metadata'));
  }, []);

  // Apply theme attribute to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', preferences.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', preferences.theme === 'night' ? '#051614' : '#052922');
    }
  }, [preferences.theme]);

  // Network listeners
  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  // Live Weather Fetch (Open-Meteo — graceful unavailable state when offline or error)
  const refreshWeather = useCallback(() => {
    if (!navigator.onLine) {
      setWeather({
        loading: false,
        data: null,
        unavailableReason: 'Weather unavailable while offline.',
      });
      return;
    }
    setWeather((prev) => ({ ...prev, loading: true, unavailableReason: null }));
    fetchOpenMeteoWeather(preferences.location.latitude, preferences.location.longitude)
      .then((data) => {
        setWeather({ loading: false, data, unavailableReason: null });
      })
      .catch(() => {
        setWeather({
          loading: false,
          data: null,
          unavailableReason: 'Live weather currently unavailable.',
        });
      });
  }, [preferences.location.latitude, preferences.location.longitude]);

  useEffect(() => {
    refreshWeather();
  }, [refreshWeather, isOnline]);

  // Persist local state
  useEffect(() => saveJson('preferences', preferences), [preferences]);
  useEffect(() => saveJson('last_read', lastRead), [lastRead]);
  useEffect(() => saveJson('reading_goal', readingGoal), [readingGoal]);
  useEffect(() => saveJson('bookmarks', bookmarks), [bookmarks]);
  useEffect(() => saveJson('history', history), [history]);
  useEffect(() => saveJson('tasbeeh', tasbeeh), [tasbeeh]);
  useEffect(() => saveJson('ramadan', ramadan), [ramadan]);

  // Hydrate critical state from native Android SharedPreferences if newer than web localStorage
  useEffect(() => {
    hydrateNativeCriticalState()
      .then((nativeState) => {
        if (nativeState.lastRead) {
          setLastRead((prev) => {
            const prevTs = Date.parse(prev.updatedAt || '1970-01-01T00:00:00Z') || 0;
            const natTs = Date.parse(nativeState.lastRead!.updatedAt || '1970-01-01T00:00:00Z') || 0;
            return natTs > prevTs ? nativeState.lastRead! : prev;
          });
        }
        if (nativeState.bookmarks && nativeState.bookmarks.length > 0) {
          setBookmarks((prev) => (prev.length === 0 ? nativeState.bookmarks! : prev));
        }
      })
      .catch(() => {});
  }, []);

  // Keep refs of latest state for sync
  const stateRef = useRef({ preferences, lastRead, readingGoal, bookmarks, history, tasbeeh, ramadan });
  stateRef.current = { preferences, lastRead, readingGoal, bookmarks, history, tasbeeh, ramadan };
  const inFlightSyncRef = useRef(false);

  const applyCloudBundle = useCallback((cloud: Awaited<ReturnType<typeof pullUserDataFromCloud>>) => {
    if (!cloud) return;
    if (cloud.preferences) {
      setPreferences((prev) => ({
        ...prev,
        ...cloud.preferences,
        prayerReminders: {
          ...prev.prayerReminders,
          ...(cloud.preferences?.prayerReminders || {}),
          perPrayerAdhan: {
            ...prev.prayerReminders.perPrayerAdhan,
            ...(cloud.preferences?.prayerReminders?.perPrayerAdhan || {}),
          },
        },
        location: { ...prev.location, ...(cloud.preferences?.location || {}) },
      }));
    }
    if (cloud.lastRead && cloud.lastRead.page >= 1 && cloud.lastRead.page <= 604) {
      // Never overwrite newer local reading progress with stale cloud state
      setLastRead((prev) => {
        const prevTs = Date.parse(prev.updatedAt || '1970-01-01T00:00:00Z') || 0;
        const cloudTs = Date.parse(cloud.lastRead!.updatedAt || '1970-01-01T00:00:00Z') || 0;
        return cloudTs >= prevTs ? cloud.lastRead! : prev;
      });
    }
    if (cloud.readingGoal) setReadingGoal(cloud.readingGoal);
    if (cloud.bookmarks && cloud.bookmarks.length > 0) setBookmarks(cloud.bookmarks);
    if (cloud.history && cloud.history.length > 0) setHistory(cloud.history);
    if (cloud.tasbeeh && cloud.tasbeeh.length > 0) setTasbeeh(cloud.tasbeeh);
    if (cloud.ramadanTracker) setRamadan(cloud.ramadanTracker);
  }, []);

  const syncNow = useCallback(
    async (direction: 'push' | 'pull' = 'push') => {
      if (!user) {
        setSyncStatus({ state: 'guest', lastSyncedAt: null });
        return;
      }
      if (!navigator.onLine) {
        setSyncStatus((prev) => ({ ...prev, state: 'offline' }));
        return;
      }
      if (inFlightSyncRef.current) return;
      inFlightSyncRef.current = true;
      setSyncStatus((prev) => ({ ...prev, state: 'syncing', errorMessage: undefined }));
      try {
        if (direction === 'pull') {
          const cloud = await pullUserDataFromCloud(user);
          if (cloud) {
            applyCloudBundle(cloud);
            showToast('Cloud data restored to this device.');
          } else {
            await pushUserDataToCloud(user, {
              ...stateRef.current,
              ramadanTracker: stateRef.current.ramadan,
            });
          }
        } else {
          await pushUserDataToCloud(user, {
            ...stateRef.current,
            ramadanTracker: stateRef.current.ramadan,
          });
        }
        setSyncStatus({ state: 'synced', lastSyncedAt: new Date().toISOString() });
      } catch (err) {
        setSyncStatus({
          state: 'error',
          lastSyncedAt: null,
          errorMessage: err instanceof Error ? err.message : 'Sync failed',
        });
      } finally {
        inFlightSyncRef.current = false;
      }
    },
    [user, applyCloudBundle, showToast]
  );

  // Auth listener
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let mounted = true;
    getCurrentSession()
      .then(async (session) => {
        if (!mounted) return;
        const u = session?.user ?? null;
        setUser(u);
        setAuthLoading(false);
        if (u && navigator.onLine) {
          setSyncStatus({ state: 'syncing', lastSyncedAt: null });
          try {
            const cloud = await pullUserDataFromCloud(u);
            if (cloud && mounted) applyCloudBundle(cloud);
            if (mounted) setSyncStatus({ state: 'synced', lastSyncedAt: new Date().toISOString() });
          } catch {
            if (mounted) setSyncStatus({ state: 'error', lastSyncedAt: null, errorMessage: 'Could not restore cloud data.' });
          }
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (event === 'SIGNED_IN' && u && navigator.onLine) {
        setSyncStatus({ state: 'syncing', lastSyncedAt: null });
        try {
          const cloud = await pullUserDataFromCloud(u);
          if (cloud) {
            applyCloudBundle(cloud);
          } else {
            await pushUserDataToCloud(u, {
              ...stateRef.current,
              ramadanTracker: stateRef.current.ramadan,
            });
          }
          setSyncStatus({ state: 'synced', lastSyncedAt: new Date().toISOString() });
        } catch (err) {
          setSyncStatus({
            state: 'error',
            lastSyncedAt: null,
            errorMessage: err instanceof Error ? err.message : 'Cloud sync failed',
          });
        }
      } else if (event === 'SIGNED_OUT') {
        setSyncStatus({ state: 'guest', lastSyncedAt: null });
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [applyCloudBundle]);

  // Debounced auto-sync when signed in and state changes
  const autoSyncTimer = useRef<number | null>(null);
  const scheduleAutoSync = useCallback(() => {
    if (!user || !navigator.onLine) return;
    if (autoSyncTimer.current) window.clearTimeout(autoSyncTimer.current);
    autoSyncTimer.current = window.setTimeout(() => {
      syncNow('push');
    }, 3500);
  }, [user, syncNow]);

  const updatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setPreferences((prev) => {
        const next: AppPreferences = {
          ...prev,
          ...patch,
          prayerReminders: patch.prayerReminders
            ? {
                ...prev.prayerReminders,
                ...patch.prayerReminders,
                perPrayerAdhan: patch.prayerReminders.perPrayerAdhan
                  ? {
                      ...prev.prayerReminders.perPrayerAdhan,
                      ...patch.prayerReminders.perPrayerAdhan,
                    }
                  : prev.prayerReminders.perPrayerAdhan,
              }
            : prev.prayerReminders,
          location: patch.location ? { ...prev.location, ...patch.location } : prev.location,
        };
        saveJson('preferences', next);
        return next;
      });
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const toggleFavoriteAdhan = useCallback(
    (adhanId: string) => {
      setPreferences((prev) => {
        const current = prev.favoriteAdhanIds || [];
        const exists = current.includes(adhanId);
        const nextFavs = exists ? current.filter((id) => id !== adhanId) : [...current, adhanId];
        const next = { ...prev, favoriteAdhanIds: nextFavs };
        saveJson('preferences', next);
        return next;
      });
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  // Automatic GPS location detection with reverse geocoding + exact IANA timezone
  const detectMyLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('GPS location is unavailable on this device. Please select your city manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const detected = await reverseGeocodeLocation(pos.coords.latitude, pos.coords.longitude);
          updatePreferences({ location: detected });
          showToast(`Location updated to ${detected.city}, ${detected.country} (${detected.timeZone}).`);
        } catch {
          updatePreferences({
            location: {
              city: `GPS ${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
              country: 'Detected Location',
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
              mode: 'auto',
            },
          });
          showToast('Prayer times updated for your GPS coordinates.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast('Location permission denied or unavailable. Manual city selection remains active.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }, [showToast, updatePreferences]);

  const openQuran = useCallback(
    (target: QuranNavTarget) => {
      const targetView: QuranViewMode =
        target.mode === 'mushaf' || target.mode === 'page'
          ? 'mushaf'
          : target.openInReader
          ? 'reader'
          : target.mode === 'juz'
          ? 'juzs'
          : target.mode === 'manzil'
          ? 'manzil'
          : target.mode === 'special' && target.specialId
          ? 'reader'
          : target.ayah
          ? 'reader'
          : 'surahs';

      setQuranTarget({ ...target, nonce: Date.now() });
      const cur = navStackRef.current[navStackRef.current.length - 1] || {
        tab: 'home' as AppTab,
        toolView: 'hub' as ToolView,
        quranViewMode: 'mushaf' as QuranViewMode,
      };
      pushNavState({ tab: 'quran', toolView: cur.toolView, quranViewMode: targetView });
      setDrawerOpen(false);
    },
    [pushNavState]
  );

  const openTool = useCallback(
    (view: ToolView) => {
      const cur = navStackRef.current[navStackRef.current.length - 1] || {
        tab: 'home' as AppTab,
        toolView: 'hub' as ToolView,
        quranViewMode: 'mushaf' as QuranViewMode,
      };
      pushNavState({ tab: 'tools', toolView: view, quranViewMode: cur.quranViewMode });
      setDrawerOpen(false);
    },
    [pushNavState]
  );

  const openRoohCategory = useCallback(
    (cat: ReciterCategory | 'all' | 'favorites') => {
      setRoohCategory(cat);
      openTool('rooh');
    },
    [openTool]
  );

  const markReadPosition = useCallback(
    (surah: number, ayah: number, page: number, juz: number, countAsProgress = true) => {
      const safeSurah = Math.max(1, Math.min(114, surah || 1));
      const safeAyah = Math.max(1, ayah || 1);
      const safePage = Math.max(1, Math.min(604, page || 1));
      const safeJuz = Math.max(1, Math.min(30, juz || 1));
      const nowIso = new Date().toISOString();
      const nextLastRead: LastReadState = {
        surah: safeSurah,
        ayah: safeAyah,
        page: safePage,
        juz: safeJuz,
        updatedAt: nowIso,
      };
      // Synchronously persist immediately so sudden app close / refresh never loses last-read progress
      saveJson('last_read', nextLastRead);
      setLastRead(nextLastRead);
      setHistory((prev) => {
        const filtered = prev.filter((h) => !(h.surahNumber === safeSurah && h.ayahNumber === safeAyah));
        const nextHist = [
          {
            id: `${safeSurah}:${safeAyah}:${Date.now()}`,
            surahNumber: safeSurah,
            ayahNumber: safeAyah,
            juzNumber: safeJuz,
            pageNumber: safePage,
            readAt: nowIso,
          },
          ...filtered,
        ].slice(0, 60);
        saveJson('history', nextHist);
        return nextHist;
      });
      if (countAsProgress) {
        setReadingGoal((prev) => {
          const today = todayIsoDate();
          const isSameDay = prev.lastActiveDate === today;
          const prevDate = new Date(prev.lastActiveDate + 'T00:00:00');
          const todayDate = new Date(today + 'T00:00:00');
          const dayDiff = Math.round((todayDate.getTime() - prevDate.getTime()) / 86400000);
          const nextStreak = isSameDay
            ? Math.max(1, prev.streakDays)
            : dayDiff === 1
            ? prev.streakDays + 1
            : 1;
          const nextGoal = {
            ...prev,
            todayAyahsRead: (isSameDay ? prev.todayAyahsRead : 0) + 1,
            totalAyahsRead: prev.totalAyahsRead + 1,
            streakDays: nextStreak,
            lastActiveDate: today,
          };
          saveJson('reading_goal', nextGoal);
          return nextGoal;
        });
      }
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const updateDailyTarget = useCallback(
    (target: number) => {
      setReadingGoal((prev) => ({ ...prev, dailyAyahTarget: Math.max(5, Math.min(300, target)) }));
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const toggleBookmark = useCallback(
    (item: Omit<BookmarkItem, 'id' | 'createdAt'>): boolean => {
      const exists = stateRef.current.bookmarks.some(
        (b) => b.kind === item.kind && b.refId === item.refId
      );
      const added = !exists;
      setBookmarks((prev) => {
        const existingIdx = prev.findIndex((b) => b.kind === item.kind && b.refId === item.refId);
        const nextList =
          existingIdx >= 0
            ? prev.filter((_, idx) => idx !== existingIdx)
            : [
                {
                  ...item,
                  id: `${item.kind}-${item.refId}-${Date.now()}`,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ];
        saveJson('bookmarks', nextList);
        return nextList;
      });
      scheduleAutoSync();
      return added;
    },
    [scheduleAutoSync]
  );

  const addLabeledBookmark = useCallback(
    (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => {
      setBookmarks((prev) => {
        const nextItem: BookmarkItem = {
          ...item,
          id: `${item.kind}-${item.refId}-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        const withoutSameRef = prev.filter((b) => !(b.kind === item.kind && b.refId === item.refId));
        const nextList = [nextItem, ...withoutSameRef];
        saveJson('bookmarks', nextList);
        return nextList;
      });
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const removeBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => {
        const nextList = prev.filter((b) => b.id !== id);
        saveJson('bookmarks', nextList);
        return nextList;
      });
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    scheduleAutoSync();
  }, [scheduleAutoSync]);

  const incrementTasbeeh = useCallback(
    (key: string) => {
      setTasbeeh((prev) =>
        prev.map((c) => {
          if (c.key !== key) return c;
          const next = c.currentCount + 1;
          return {
            ...c,
            currentCount: next > c.targetCount ? 1 : next,
            totalCount: c.totalCount + 1,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const resetTasbeeh = useCallback(
    (key: string) => {
      setTasbeeh((prev) =>
        prev.map((c) => (c.key === key ? { ...c, currentCount: 0, updatedAt: new Date().toISOString() } : c))
      );
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const addCustomTasbeeh = useCallback(
    (titleEn: string, titleAr: string, targetCount: number) => {
      const key = `custom-${Date.now()}`;
      setTasbeeh((prev) => [
        ...prev,
        {
          key,
          titleEn: titleEn.trim(),
          titleUr: titleAr.trim() || titleEn.trim(),
          titleAr: titleAr.trim() || titleEn.trim(),
          targetCount: Math.max(1, targetCount),
          currentCount: 0,
          totalCount: 0,
          isCustom: true,
          updatedAt: new Date().toISOString(),
        },
      ]);
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const deleteCustomTasbeeh = useCallback(
    (key: string) => {
      setTasbeeh((prev) => prev.filter((c) => c.key !== key));
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const updateRamadanDay = useCallback(
    (day: number, patch: Partial<RamadanDayLog>) => {
      setRamadan((prev) => {
        const current = prev.days[day] || {
          fasted: false,
          taraweeh: false,
          quranPages: 0,
          dhikr: false,
          sadaqah: false,
        };
        return {
          ...prev,
          days: {
            ...prev.days,
            [day]: { ...current, ...patch },
          },
        };
      });
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const handleSignOut = useCallback(async () => {
    await signOutAccount();
    setUser(null);
    setSyncStatus({ state: 'guest', lastSyncedAt: null });
    showToast('Signed out. Local Quran reading & progress remain available in Guest Mode.');
  }, [showToast]);

  const exportBackup = useCallback(() => exportAllBackupJson(), []);

  const importBackup = useCallback(
    (rawJson: string) => {
      const restored = importBackupJson(rawJson);
      setPreferences(restored.preferences);
      setLastRead(restored.lastRead);
      setReadingGoal(restored.readingGoal);
      setBookmarks(restored.bookmarks);
      setHistory(restored.history);
      setTasbeeh(restored.tasbeeh);
      setRamadan(restored.ramadanTracker);
      showToast('Backup restored successfully.');
    },
    [showToast]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      meta,
      metaError,
      activeTab,
      setActiveTab,
      toolView,
      setToolView,
      quranViewMode,
      setQuranViewMode,
      roohCategory,
      setRoohCategory,
      openRoohCategory,
      canGoBack: stackDepth > 1 || activeTab !== 'home',
      navigateBack,
      drawerOpen,
      setDrawerOpen,
      quranTarget,
      openQuran,
      openTool,
      preferences,
      updatePreferences,
      toggleFavoriteAdhan,
      lastRead,
      markReadPosition,
      readingGoal,
      updateDailyTarget,
      bookmarks,
      toggleBookmark,
      addLabeledBookmark,
      removeBookmark,
      history,
      clearHistory,
      tasbeeh,
      incrementTasbeeh,
      resetTasbeeh,
      addCustomTasbeeh,
      deleteCustomTasbeeh,
      ramadan,
      updateRamadanDay,
      isOnline,
      weather,
      refreshWeather,
      locating,
      detectMyLocation,
      toast,
      showToast,
      user,
      authLoading,
      cloudConfigured: isCloudConfigured,
      syncStatus,
      syncNow,
      handleSignOut,
      exportBackup,
      importBackup,
    }),
    [
      meta,
      metaError,
      activeTab,
      setActiveTab,
      toolView,
      setToolView,
      quranViewMode,
      setQuranViewMode,
      roohCategory,
      openRoohCategory,
      stackDepth,
      navigateBack,
      drawerOpen,
      quranTarget,
      openQuran,
      openTool,
      preferences,
      updatePreferences,
      toggleFavoriteAdhan,
      lastRead,
      markReadPosition,
      readingGoal,
      updateDailyTarget,
      bookmarks,
      toggleBookmark,
      addLabeledBookmark,
      removeBookmark,
      history,
      clearHistory,
      tasbeeh,
      incrementTasbeeh,
      resetTasbeeh,
      addCustomTasbeeh,
      deleteCustomTasbeeh,
      ramadan,
      updateRamadanDay,
      isOnline,
      weather,
      refreshWeather,
      locating,
      detectMyLocation,
      toast,
      showToast,
      user,
      authLoading,
      syncStatus,
      syncNow,
      handleSignOut,
      exportBackup,
      importBackup,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
