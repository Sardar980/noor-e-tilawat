import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { loadQuranMeta } from '../services/quranData';
import {
  exportAllBackupJson,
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
  SyncStatus,
  TasbeehCounter,
  ToolView,
} from '../types';

export interface QuranNavTarget {
  surah: number;
  ayah?: number;
  mode?: 'surah' | 'juz' | 'page' | 'special';
  juz?: number;
  page?: number;
  specialId?: string;
  openInReader?: boolean;
  nonce?: number;
}

interface AppContextValue {
  meta: QuranMeta | null;
  metaError: string | null;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  toolView: ToolView;
  setToolView: (view: ToolView) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  quranTarget: QuranNavTarget;
  openQuran: (target: QuranNavTarget) => void;
  openTool: (view: ToolView) => void;
  preferences: AppPreferences;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  lastRead: LastReadState;
  markReadPosition: (surah: number, ayah: number, page: number, juz: number, countAsProgress?: boolean) => void;
  readingGoal: ReadingGoalState;
  updateDailyTarget: (target: number) => void;
  bookmarks: BookmarkItem[];
  toggleBookmark: (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => boolean;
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

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [toolView, setToolView] = useState<ToolView>('hub');
  const [drawerOpen, setDrawerOpen] = useState(false);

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
      metaTheme.setAttribute('content', preferences.theme === 'night' ? '#061712' : '#063729');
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

  // Persist local state
  useEffect(() => saveJson('preferences', preferences), [preferences]);
  useEffect(() => saveJson('last_read', lastRead), [lastRead]);
  useEffect(() => saveJson('reading_goal', readingGoal), [readingGoal]);
  useEffect(() => saveJson('bookmarks', bookmarks), [bookmarks]);
  useEffect(() => saveJson('history', history), [history]);
  useEffect(() => saveJson('tasbeeh', tasbeeh), [tasbeeh]);
  useEffect(() => saveJson('ramadan', ramadan), [ramadan]);

  // Keep refs of latest state for sync
  const stateRef = useRef({ preferences, lastRead, readingGoal, bookmarks, history, tasbeeh, ramadan });
  stateRef.current = { preferences, lastRead, readingGoal, bookmarks, history, tasbeeh, ramadan };

  const applyCloudBundle = useCallback((cloud: Awaited<ReturnType<typeof pullUserDataFromCloud>>) => {
    if (!cloud) return;
    if (cloud.preferences) setPreferences((prev) => ({ ...prev, ...cloud.preferences }));
    if (cloud.lastRead) setLastRead(cloud.lastRead);
    if (cloud.readingGoal) setReadingGoal(cloud.readingGoal);
    if (cloud.bookmarks) setBookmarks(cloud.bookmarks);
    if (cloud.history) setHistory(cloud.history);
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
      setPreferences((prev) => ({
        ...prev,
        ...patch,
        prayerReminders: patch.prayerReminders
          ? { ...prev.prayerReminders, ...patch.prayerReminders }
          : prev.prayerReminders,
        location: patch.location ? { ...prev.location, ...patch.location } : prev.location,
      }));
      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const openQuran = useCallback((target: QuranNavTarget) => {
    setQuranTarget(target);
    setActiveTab('quran');
    setDrawerOpen(false);
  }, []);

  const openTool = useCallback((view: ToolView) => {
    setToolView(view);
    setActiveTab('tools');
    setDrawerOpen(false);
  }, []);

  const markReadPosition = useCallback(
    (surah: number, ayah: number, page: number, juz: number, countAsProgress = true) => {
      const nowIso = new Date().toISOString();
      setLastRead({ surah, ayah, page, juz, updatedAt: nowIso });
      setHistory((prev) => {
        const filtered = prev.filter((h) => !(h.surahNumber === surah && h.ayahNumber === ayah));
        return [
          { id: `${surah}:${ayah}:${Date.now()}`, surahNumber: surah, ayahNumber: ayah, juzNumber: juz, pageNumber: page, readAt: nowIso },
          ...filtered,
        ].slice(0, 60);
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
          return {
            ...prev,
            todayAyahsRead: (isSameDay ? prev.todayAyahsRead : 0) + 1,
            totalAyahsRead: prev.totalAyahsRead + 1,
            streakDays: nextStreak,
            lastActiveDate: today,
          };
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
      let added = false;
      setBookmarks((prev) => {
        const existingIdx = prev.findIndex((b) => b.kind === item.kind && b.refId === item.refId);
        if (existingIdx >= 0) {
          added = false;
          return prev.filter((_, idx) => idx !== existingIdx);
        }
        added = true;
        return [
          {
            ...item,
            id: `${item.kind}-${item.refId}-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
      scheduleAutoSync();
      return added;
    },
    [scheduleAutoSync]
  );

  const removeBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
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
      drawerOpen,
      setDrawerOpen,
      quranTarget,
      openQuran,
      openTool,
      preferences,
      updatePreferences,
      lastRead,
      markReadPosition,
      readingGoal,
      updateDailyTarget,
      bookmarks,
      toggleBookmark,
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
      toolView,
      drawerOpen,
      quranTarget,
      openQuran,
      openTool,
      preferences,
      updatePreferences,
      lastRead,
      markReadPosition,
      readingGoal,
      updateDailyTarget,
      bookmarks,
      toggleBookmark,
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
