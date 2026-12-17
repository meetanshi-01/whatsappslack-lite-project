/**
 * Tiny IndexedDB key/value store for CryptoKey objects.
 * Private keys are saved as NON-EXTRACTABLE CryptoKeys, so page scripts can use
 * them to derive secrets but can never read the raw key material.
 * Falls back to memory if IndexedDB is unavailable (e.g. some private modes).
 */
const DB_NAME = 'wsl-keystore';
const STORE = 'keys';
const memory = new Map();
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch(() => null);
  }
  return dbPromise;
}

function run(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function keystoreGet(key) {
  const db = await openDb();
  if (!db) return memory.get(key);
  try {
    return await run(db, 'readonly', (s) => s.get(key));
  } catch {
    return memory.get(key);
  }
}

export async function keystoreSet(key, value) {
  memory.set(key, value);
  const db = await openDb();
  if (!db) return;
  try {
    await run(db, 'readwrite', (s) => s.put(value, key));
  } catch {
    /* kept in memory for this session */
  }
}
