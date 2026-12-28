import type { ImpulsoData } from '../types';
import { createSeedData } from '../data/seed';
import { normalizeGoal } from '../utils/validation';

const DB_NAME = 'impulso_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_snapshot_v2';
const LS_KEY = 'impulso_state_backup_v2';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB indisponível neste ambiente.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Erro ao abrir IndexedDB.'));
  });
}

function sanitizeLoadedState(raw: ImpulsoData): ImpulsoData {
  return {
    version: raw.version || '1.0.0',
    goals: Array.isArray(raw.goals) ? raw.goals.map((g) => normalizeGoal(g)) : [],
    checkIns: Array.isArray(raw.checkIns) ? raw.checkIns : [],
    reminders: Array.isArray(raw.reminders) ? raw.reminders : [],
    settings: {
      theme:
        raw.settings?.theme === 'cream' ||
        raw.settings?.theme === 'dark' ||
        raw.settings?.theme === 'soft' ||
        raw.settings?.theme === 'colorful'
          ? raw.settings.theme
          : 'soft',
      tone: raw.settings?.tone ?? 'encouraging',
      notificationsEnabled: Boolean(raw.settings?.notificationsEnabled),
      userName: raw.settings?.userName ?? '',
    },
  };
}

async function readFromIndexedDB(): Promise<ImpulsoData | null> {
  try {
    const db = await openDatabase();
    return await new Promise<ImpulsoData | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        const result = req.result as ImpulsoData | undefined;
        resolve(result ? sanitizeLoadedState(result) : null);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDB(data: ImpulsoData): Promise<boolean> {
  try {
    const db = await openDatabase();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(data, STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return false;
  }
}

function readFromLocalStorage(): ImpulsoData | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ImpulsoData;
    if (!parsed || !Array.isArray(parsed.goals)) return null;
    return sanitizeLoadedState(parsed);
  } catch {
    return null;
  }
}

function writeToLocalStorage(data: ImpulsoData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // Silencioso caso o WebView esteja com quota cheia
  }
}

export async function loadAppState(): Promise<ImpulsoData> {
  const fromIdb = await readFromIndexedDB();
  if (fromIdb && Array.isArray(fromIdb.goals)) {
    writeToLocalStorage(fromIdb);
    return fromIdb;
  }

  const fromLs = readFromLocalStorage();
  if (fromLs && Array.isArray(fromLs.goals)) {
    await writeToIndexedDB(fromLs);
    return fromLs;
  }

  const seeded = createSeedData();
  await saveAppState(seeded);
  return seeded;
}

export async function saveAppState(data: ImpulsoData): Promise<void> {
  writeToLocalStorage(data);
  await writeToIndexedDB(data);
}

export async function resetToSeedState(): Promise<ImpulsoData> {
  const fresh = createSeedData();
  await saveAppState(fresh);
  return fresh;
}
