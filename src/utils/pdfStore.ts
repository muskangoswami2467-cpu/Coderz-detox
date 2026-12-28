export interface PdfRecord {
  id: string;
  title: string;
  subject: string;
  sourceType: 'local' | 'url';
  url?: string;
  fileName?: string;
  sizeBytes?: number;
  createdAt: string;
}

const DB_NAME = 'cgg_notes_pdfs_db';
const DB_VERSION = 1;
const STORE_BLOBS = 'pdf_blobs';
const META_KEY = 'cgg_pdf_meta_v1';
const PIN_HASH_KEY = 'cgg_owner_pin_hash_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB unavailable'));
  });
}

export function loadPdfMeta(): PdfRecord[] {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePdfMeta(records: PdfRecord[]): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(records));
  } catch {
    // ignore quota errors
  }
}

export async function storeLocalPdfBlob(id: string, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readwrite');
    tx.objectStore(STORE_BLOBS).put(blob, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Could not save PDF to IndexedDB'));
    };
  });
}

export async function getLocalPdfBlob(id: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_BLOBS).get(id);
    req.onsuccess = () => {
      db.close();
      resolve(req.result instanceof Blob ? req.result : null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('Could not read PDF from IndexedDB'));
    };
  });
}

export async function deleteLocalPdfBlob(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readwrite');
    tx.objectStore(STORE_BLOBS).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Could not delete PDF from IndexedDB'));
    };
  });
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`cgg-salt-v1:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hasConfiguredPin(): boolean {
  try {
    return Boolean(localStorage.getItem(PIN_HASH_KEY));
  } catch {
    return false;
  }
}

export async function saveOwnerPin(pin: string): Promise<void> {
  const h = await hashPin(pin);
  localStorage.setItem(PIN_HASH_KEY, h);
}

export async function verifyOwnerPin(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PIN_HASH_KEY);
  if (!stored) return false;
  const h = await hashPin(pin);
  return h === stored;
}
