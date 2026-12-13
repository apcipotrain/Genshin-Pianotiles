const DB_NAME = 'piano_tiles_2_original_audio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export interface StoredAudioRecord {
  songId: string;
  source: 'file' | 'url';
  label: string;
  blob?: Blob;
  url?: string;
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function getIndexedDB(): IDBFactory | null {
  try {
    if (typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && globalThis.indexedDB) {
      return globalThis.indexedDB;
    }
  } catch {
    // Accessing indexedDB can throw SecurityError in restricted environments
  }
  return null;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (dbPromise) {
    return dbPromise;
  }

  const idb = getIndexedDB();
  if (!idb) {
    return Promise.resolve(null);
  }

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = idb.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'songId' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function loadAllStoredAudioMeta(): Promise<
  Record<string, Omit<StoredAudioRecord, 'blob'>>
> {
  const db = await openDatabase();
  if (!db) {
    return {};
  }

  return new Promise<Record<string, Omit<StoredAudioRecord, 'blob'>>>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const result: Record<string, Omit<StoredAudioRecord, 'blob'>> = {};
      const cursorReq = store.openCursor();

      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) {
          resolve(result);
          return;
        }
        const rec = cursor.value as Partial<StoredAudioRecord> | undefined;
        if (
          rec &&
          typeof rec.songId === 'string' &&
          (rec.source === 'file' || rec.source === 'url')
        ) {
          const meta: Omit<StoredAudioRecord, 'blob'> = {
            songId: rec.songId,
            source: rec.source,
            label: typeof rec.label === 'string' ? rec.label : rec.songId,
            updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
          };
          if (typeof rec.url === 'string') {
            meta.url = rec.url;
          }
          result[rec.songId] = meta;
        }
        cursor.continue();
      };

      cursorReq.onerror = () => resolve(result);
      tx.onabort = () => resolve(result);
    } catch {
      resolve({});
    }
  });
}

export async function loadStoredAudioRecord(songId: string): Promise<StoredAudioRecord | null> {
  const db = await openDatabase();
  if (!db) {
    return null;
  }

  return new Promise<StoredAudioRecord | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(songId);

      req.onsuccess = () => {
        const rec = req.result as StoredAudioRecord | undefined;
        if (!rec || typeof rec.songId !== 'string') {
          resolve(null);
          return;
        }
        resolve(rec);
      };

      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveStoredAudioRecord(record: StoredAudioRecord): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    return;
  }

  return new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteStoredAudioRecord(songId: string): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    return;
  }

  return new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(songId);

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}
