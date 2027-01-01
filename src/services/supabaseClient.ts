import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  AppPreferences,
  BookmarkItem,
  LastReadState,
  RamadanTrackerState,
  ReadingGoalState,
  ReadingHistoryItem,
  TasbeehCounter,
} from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isCloudConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(supabaseUrl!, supabasePublishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'noor-e-tilawat-auth',
      },
    })
  : null;

export interface CloudUserBundle {
  displayName?: string;
  lastRead: LastReadState;
  readingGoal: ReadingGoalState;
  preferences: AppPreferences;
  ramadanTracker: RamadanTrackerState;
  bookmarks: BookmarkItem[];
  history: ReadingHistoryItem[];
  tasbeeh: TasbeehCounter[];
}

export async function signUpWithEmail(email: string, password: string, displayName: string) {
  if (!supabase) throw new Error('Cloud authentication is not configured.');
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: displayName.trim() },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Cloud authentication is not configured.');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function sendPasswordReset(email: string) {
  if (!supabase) throw new Error('Cloud authentication is not configured.');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: window.location.origin,
  });
  if (error) throw error;
}

export async function signOutAccount() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function pushUserDataToCloud(user: User, bundle: CloudUserBundle): Promise<void> {
  if (!supabase) throw new Error('Cloud sync unavailable.');

  const { error: stateErr } = await supabase.from('nt_user_state').upsert(
    {
      user_id: user.id,
      display_name: bundle.displayName || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Reader',
      last_read: bundle.lastRead,
      reading_goal: bundle.readingGoal,
      preferences: bundle.preferences,
      ramadan_tracker: bundle.ramadanTracker,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (stateErr) throw stateErr;

  // Safe non-destructive bookmark sync: deduplicate, upsert active bookmarks first, then prune only deleted ones
  const dedupedBookmarks = Array.from(
    new Map(bundle.bookmarks.slice(0, 200).map((b) => [`${b.kind}:${b.refId}`, b])).values()
  );
  if (dedupedBookmarks.length > 0) {
    const bmRows = dedupedBookmarks.map((b) => ({
      user_id: user.id,
      kind: b.kind,
      surah_number: b.surahNumber ?? null,
      ayah_number: b.ayahNumber ?? null,
      ref_id: b.refId,
      title: b.title,
      note: b.note ?? null,
      created_at: b.createdAt,
    }));
    const { error: bmErr } = await supabase
      .from('nt_bookmarks')
      .upsert(bmRows, { onConflict: 'user_id,kind,ref_id' });
    if (bmErr) throw bmErr;
  }
  const { data: existingBm } = await supabase
    .from('nt_bookmarks')
    .select('id, kind, ref_id')
    .eq('user_id', user.id);
  if (existingBm && existingBm.length > 0) {
    const activeKeys = new Set(dedupedBookmarks.map((b) => `${b.kind}:${b.refId}`));
    const staleIds = existingBm
      .filter((row) => !activeKeys.has(`${row.kind}:${row.ref_id}`))
      .map((row) => row.id);
    if (staleIds.length > 0) {
      await supabase.from('nt_bookmarks').delete().eq('user_id', user.id).in('id', staleIds);
    }
  }

  // Sync recent reading history (deduplicated up to 60 items)
  if (bundle.history.length > 0) {
    const dedupedHist = Array.from(
      new Map(bundle.history.slice(0, 60).map((h) => [`${h.surahNumber}:${h.ayahNumber}`, h])).values()
    );
    const { error: delHistErr } = await supabase.from('nt_reading_history').delete().eq('user_id', user.id);
    if (delHistErr) throw delHistErr;
    const histRows = dedupedHist.map((h) => ({
      user_id: user.id,
      surah_number: h.surahNumber,
      ayah_number: h.ayahNumber,
      juz_number: h.juzNumber,
      page_number: h.pageNumber,
      read_at: h.readAt,
    }));
    const { error: histErr } = await supabase.from('nt_reading_history').insert(histRows);
    if (histErr) throw histErr;
  }

  // Sync tasbeeh counters
  if (bundle.tasbeeh.length > 0) {
    const tasbeehRows = bundle.tasbeeh.map((t) => ({
      user_id: user.id,
      counter_key: t.key,
      title_ar: t.titleAr,
      title_ur: t.titleUr,
      title_en: t.titleEn,
      target_count: Math.max(1, t.targetCount),
      current_count: Math.max(0, t.currentCount),
      total_count: Math.max(0, t.totalCount),
      updated_at: t.updatedAt || new Date().toISOString(),
    }));
    const { error: tErr } = await supabase
      .from('nt_tasbeeh_counters')
      .upsert(tasbeehRows, { onConflict: 'user_id,counter_key' });
    if (tErr) throw tErr;
  }
}

export async function pullUserDataFromCloud(user: User): Promise<Partial<CloudUserBundle> | null> {
  if (!supabase) return null;

  const [stateRes, bmRes, histRes, tasbeehRes] = await Promise.all([
    supabase.from('nt_user_state').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('nt_bookmarks').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    supabase
      .from('nt_reading_history')
      .select('*')
      .eq('user_id', user.id)
      .order('read_at', { ascending: false })
      .limit(60),
    supabase.from('nt_tasbeeh_counters').select('*').eq('user_id', user.id),
  ]);

  if (stateRes.error) throw stateRes.error;
  if (!stateRes.data && (!bmRes.data || bmRes.data.length === 0)) {
    return null;
  }

  const out: Partial<CloudUserBundle> = {};
  if (stateRes.data) {
    out.displayName = stateRes.data.display_name || undefined;
    if (stateRes.data.last_read && stateRes.data.last_read.surah) {
      out.lastRead = stateRes.data.last_read as LastReadState;
    }
    if (stateRes.data.reading_goal && typeof stateRes.data.reading_goal.dailyAyahTarget === 'number') {
      out.readingGoal = stateRes.data.reading_goal as ReadingGoalState;
    }
    if (stateRes.data.preferences && stateRes.data.preferences.language) {
      out.preferences = stateRes.data.preferences as AppPreferences;
    }
    if (stateRes.data.ramadan_tracker && stateRes.data.ramadan_tracker.days) {
      out.ramadanTracker = stateRes.data.ramadan_tracker as RamadanTrackerState;
    }
  }

  if (bmRes.data && bmRes.data.length > 0) {
    out.bookmarks = bmRes.data.map((r) => ({
      id: r.id,
      kind: r.kind,
      surahNumber: r.surah_number ?? undefined,
      ayahNumber: r.ayah_number ?? undefined,
      refId: r.ref_id,
      title: r.title,
      note: r.note ?? undefined,
      createdAt: r.created_at,
    }));
  }

  if (histRes.data && histRes.data.length > 0) {
    out.history = histRes.data.map((r) => ({
      id: r.id,
      surahNumber: r.surah_number,
      ayahNumber: r.ayah_number,
      juzNumber: r.juz_number || 1,
      pageNumber: r.page_number || 1,
      readAt: r.read_at,
    }));
  }

  if (tasbeehRes.data && tasbeehRes.data.length > 0) {
    out.tasbeeh = tasbeehRes.data.map((r) => ({
      key: r.counter_key,
      titleAr: r.title_ar,
      titleUr: r.title_ur || r.title_en,
      titleEn: r.title_en,
      targetCount: r.target_count,
      currentCount: r.current_count,
      totalCount: r.total_count,
      updatedAt: r.updated_at,
    }));
  }

  return out;
}
