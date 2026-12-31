import { openDB } from 'idb';
import { getReciterById, getSurahAudioUrl } from '../data/reciters';

const DB_NAME = 'noor-e-tilawat-cache';
const DB_VERSION = 1;

export interface DownloadedAudioRecord {
  id: string; // `${reciterId}:surah:${surahNumber}`
  reciterId: string;
  reciterName: string;
  surahNumber: number;
  surahName: string;
  sizeBytes: number;
  downloadedAt: string;
}

const activeControllers = new Map<string, AbortController>();

async function getDb() {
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

export function makeAudioKey(reciterId: string, surahNumber: number): string {
  return `${reciterId}:surah:${surahNumber}`;
}

export async function listDownloadedAudio(): Promise<DownloadedAudioRecord[]> {
  try {
    const db = await getDb();
    const all = (await db.getAll('audioMeta')) as DownloadedAudioRecord[];
    return all.sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
  } catch {
    return [];
  }
}

export async function getOfflineSurahBlobUrl(reciterId: string, surahNumber: number): Promise<string | null> {
  try {
    const db = await getDb();
    const blob = (await db.get('audio', makeAudioKey(reciterId, surahNumber))) as Blob | undefined;
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function isSurahDownloaded(reciterId: string, surahNumber: number): Promise<boolean> {
  try {
    const db = await getDb();
    const meta = await db.get('audioMeta', makeAudioKey(reciterId, surahNumber));
    return Boolean(meta);
  } catch {
    return false;
  }
}

export function cancelSurahDownload(reciterId: string, surahNumber: number): void {
  const key = makeAudioKey(reciterId, surahNumber);
  const ctrl = activeControllers.get(key);
  if (ctrl) {
    ctrl.abort();
    activeControllers.delete(key);
  }
}

export async function downloadSurahForOffline(
  reciterId: string,
  surahNumber: number,
  surahName: string,
  onProgress: (percent: number, loadedBytes: number, totalBytes: number) => void
): Promise<DownloadedAudioRecord> {
  const reciter = getReciterById(reciterId);
  const resolved = getSurahAudioUrl(reciter, surahNumber);
  if (!resolved) {
    throw new Error('This reciter does not support full-Surah MP3 downloads.');
  }

  const key = makeAudioKey(reciterId, surahNumber);
  cancelSurahDownload(reciterId, surahNumber);
  const controller = new AbortController();
  activeControllers.set(key, controller);

  try {
    const resp = await fetch(resolved.url, { signal: controller.signal });
    if (!resp.ok) {
      throw new Error(`Audio server returned HTTP ${resp.status}`);
    }

    const totalBytes = Number(resp.headers.get('Content-Length') || 0);
    const reader = resp.body?.getReader();
    const chunks: BlobPart[] = [];
    let loadedBytes = 0;

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(new Uint8Array(value));
          loadedBytes += value.byteLength;
          const pct = totalBytes > 0 ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100)) : 50;
          onProgress(pct, loadedBytes, totalBytes);
        }
      }
    } else {
      const buf = await resp.arrayBuffer();
      chunks.push(buf);
      loadedBytes = buf.byteLength;
    }

    const blob = new Blob(chunks, { type: 'audio/mpeg' });
    const record: DownloadedAudioRecord = {
      id: key,
      reciterId: reciter.id,
      reciterName: reciter.name,
      surahNumber,
      surahName,
      sizeBytes: blob.size,
      downloadedAt: new Date().toISOString(),
    };

    const db = await getDb();
    await db.put('audio', blob, key);
    await db.put('audioMeta', record);
    onProgress(100, blob.size, blob.size);
    return record;
  } finally {
    activeControllers.delete(key);
  }
}

export async function deleteDownloadedSurah(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('audio', id);
  await db.delete('audioMeta', id);
}

export async function clearAllDownloadedAudio(): Promise<void> {
  const db = await getDb();
  await db.clear('audio');
  await db.clear('audioMeta');
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
