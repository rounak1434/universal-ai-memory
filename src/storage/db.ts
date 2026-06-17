/**
 * IndexedDB abstraction (architecture §6).
 *
 * Thin promise-based wrapper over the raw IndexedDB API — no external deps.
 * Shared by the service worker and popup (same extension origin).
 *
 * Object stores (MVP subset of §6.2):
 *   memories   key: id   indices: by_status, by_project, by_createdAt
 *   projects   key: id   indices: by_status
 *   meta       key: name (schema version, misc flags)
 */
import { SCHEMA_VERSION } from '../core/types';

export const DB_NAME = 'uaml';
export const DB_VERSION = 1;

export const STORE = {
  memories: 'memories',
  projects: 'projects',
  meta: 'meta',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

/** Open (and lazily cache) the database connection, running migrations. */
export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = req.result;
      const oldVersion = event.oldVersion;
      migrate(db, oldVersion);
    };

    req.onsuccess = () => {
      const db = req.result;
      // If another tab requests a newer version, close so it can upgrade.
      db.onversionchange = () => db.close();
      resolve(db);
    };

    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB upgrade blocked by another tab'));
  });

  return dbPromise;
}

/** Versioned migrations. Each `if` is additive so upgrades chain forward. */
function migrate(db: IDBDatabase, oldVersion: number): void {
  if (oldVersion < 1) {
    const memories = db.createObjectStore(STORE.memories, { keyPath: 'id' });
    memories.createIndex('by_status', 'status', { unique: false });
    memories.createIndex('by_project', 'projectId', { unique: false });
    memories.createIndex('by_createdAt', 'createdAt', { unique: false });

    const projects = db.createObjectStore(STORE.projects, { keyPath: 'id' });
    projects.createIndex('by_status', 'status', { unique: false });

    const meta = db.createObjectStore(STORE.meta, { keyPath: 'name' });
    meta.add({ name: 'schemaVersion', value: SCHEMA_VERSION });
  }
  // future: if (oldVersion < 2) { ... }
}

type Mode = 'readonly' | 'readwrite';

/** Run a function within a transaction over the given store(s). */
export async function tx<T>(
  stores: string | string[],
  mode: Mode,
  fn: (txn: IDBTransaction) => Promise<T> | T,
): Promise<T> {
  const db = await openDB();
  return new Promise<T>((resolve, reject) => {
    const txn = db.transaction(stores, mode);
    let result: T;
    txn.oncomplete = () => resolve(result);
    txn.onerror = () => reject(txn.error);
    txn.onabort = () => reject(txn.error ?? new Error('Transaction aborted'));
    Promise.resolve(fn(txn)).then((r) => {
      result = r;
    }).catch((err) => {
      try {
        txn.abort();
      } catch {
        /* already aborted */
      }
      reject(err);
    });
  });
}

/** Promisify a single IDBRequest. */
export function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Read every record from a store. */
export async function getAll<T>(store: string): Promise<T[]> {
  return tx(store, 'readonly', (txn) =>
    reqToPromise<T[]>(txn.objectStore(store).getAll() as IDBRequest<T[]>),
  );
}

/** Read one record by key. */
export async function getByKey<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
  return tx(store, 'readonly', (txn) =>
    reqToPromise<T | undefined>(txn.objectStore(store).get(key) as IDBRequest<T | undefined>),
  );
}

/** Insert or update a record. */
export async function put<T>(store: string, value: T): Promise<void> {
  await tx(store, 'readwrite', (txn) => reqToPromise(txn.objectStore(store).put(value)));
}

/** Insert or update many records in one transaction. */
export async function putMany<T>(store: string, values: T[]): Promise<void> {
  await tx(store, 'readwrite', (txn) => {
    const os = txn.objectStore(store);
    for (const v of values) os.put(v);
  });
}

/** Delete a record by key. */
export async function remove(store: string, key: IDBValidKey): Promise<void> {
  await tx(store, 'readwrite', (txn) => reqToPromise(txn.objectStore(store).delete(key)));
}

/** Wipe a store (used by import "replace" mode). */
export async function clearStore(store: string): Promise<void> {
  await tx(store, 'readwrite', (txn) => reqToPromise(txn.objectStore(store).clear()));
}
