import { SAMPLE_HOUSEHOLD_RECORD, SAMPLE_NRC_RECORDS } from '../data/nrcCatalog';
import type {
  HouseholdRecord,
  NrcRecord,
  PrivateNote,
  VaultDocument,
  VaultSettings,
} from '../types/vault';

const DB_NAME = 'sarywet_eit_vault_db';
const DB_VERSION = 1;
const BLOB_STORE = 'file_blobs';

const KEY_SETTINGS = 'sarywet_eit_settings_v2';
const KEY_PORTRAITS = 'sarywet_eit_portraits_v1';

export const SAMPLE_NOTES: PrivateNote[] = [
  {
    id: 'sample-note-1',
    title: 'အရေးပေါ် ဆက်သွယ်ရန် ဖုန်းနံပါတ်များ',
    content:
      'အိမ်ဖုန်း / မိသားစု — 09-42100XXXX\nမရမ်းကုန်း ရပ်ကွက်ရုံး — 01-66XXXX\nသွေးအုပ်စု — ကိုယ်ပိုင် O (+), ဇနီး A (+)',
    category: 'emergency',
    pinned: true,
    createdAt: '2026-11-20T09:15:00.000Z',
    updatedAt: '2026-11-20T09:15:00.000Z',
  },
  {
    id: 'sample-note-2',
    title: 'ခရီးသွားလျှင် ယူသွားရန် စစ်ဆေးစာရင်း',
    content:
      '- မှတ်ပုံတင် မူရင်း + ဖုန်းထဲက မိတ္တူ\n- အိမ်ထောင်စုဇယား မိတ္တူ (ရေစိုခံအိတ်ထဲထည့်ရန်)\n- ရပ်ကွက်ထောက်ခံစာ (လိုအပ်ပါက)\n- UID နံပါတ် စာရွက်',
    category: 'travel',
    pinned: false,
    createdAt: '2026-11-20T09:20:00.000Z',
    updatedAt: '2026-11-20T09:20:00.000Z',
  },
];

export { SAMPLE_NRC_RECORDS, SAMPLE_HOUSEHOLD_RECORD };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        db.createObjectStore(BLOB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveBlob(blobId: string, blob: Blob): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    tx.objectStore(BLOB_STORE).put(blob, blobId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save file locally'));
    };
  });
}

export async function getBlob(blobId: string): Promise<Blob | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readonly');
    const req = tx.objectStore(BLOB_STORE).get(blobId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read local file'));
    };
  });
}

export async function deleteBlob(blobId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    tx.objectStore(BLOB_STORE).delete(blobId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete local file'));
    };
  });
}

export async function clearAllBlobs(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    tx.objectStore(BLOB_STORE).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to clear local files'));
    };
  });
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadLocalSettings(): VaultSettings {
  const defaults: VaultSettings = {
    language: 'my',
    theme: 'light',
    bgPreset: 'jade',
    ledEnabled: true,
    text3dEnabled: true,
    profileNote: '',
    privacyMasked: false,
    pinHash: null,
  };
  const parsed = safeParse<Partial<VaultSettings>>(
    localStorage.getItem(KEY_SETTINGS),
    {}
  );
  const validLangs = new Set(['my', 'en', 'blk', 'shn']);
  const validBgs = new Set([
    'jade',
    'ocean',
    'royal',
    'ruby',
    'amber',
    'forest',
    'rose',
    'midnight',
  ]);
  return {
    language:
      typeof parsed.language === 'string' && validLangs.has(parsed.language)
        ? (parsed.language as VaultSettings['language'])
        : defaults.language,
    theme: parsed.theme === 'dark' ? 'dark' : 'light',
    bgPreset:
      typeof parsed.bgPreset === 'string' && validBgs.has(parsed.bgPreset)
        ? (parsed.bgPreset as VaultSettings['bgPreset'])
        : defaults.bgPreset,
    ledEnabled: typeof parsed.ledEnabled === 'boolean' ? parsed.ledEnabled : true,
    text3dEnabled: typeof parsed.text3dEnabled === 'boolean' ? parsed.text3dEnabled : true,
    profileNote: typeof parsed.profileNote === 'string' ? parsed.profileNote.slice(0, 80) : '',
    privacyMasked: Boolean(parsed.privacyMasked),
    pinHash: typeof parsed.pinHash === 'string' && parsed.pinHash ? parsed.pinHash : null,
  };
}

export function persistLocalSettings(settings: VaultSettings): void {
  localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
}

export function loadLocalPortraitMap(): Record<string, string> {
  return safeParse<Record<string, string>>(localStorage.getItem(KEY_PORTRAITS), {});
}

export function saveLocalPortrait(nrcId: string, dataUrl: string): void {
  const map = loadLocalPortraitMap();
  map[nrcId] = dataUrl;
  try {
    localStorage.setItem(KEY_PORTRAITS, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota error for very large portraits
  }
}

export function deleteLocalPortrait(nrcId: string): void {
  const map = loadLocalPortraitMap();
  if (nrcId in map) {
    delete map[nrcId];
    localStorage.setItem(KEY_PORTRAITS, JSON.stringify(map));
  }
}

export function clearLocalPortraits(): void {
  localStorage.removeItem(KEY_PORTRAITS);
}

export function loadCachedUserVault(uid: string): {
  nrcs: NrcRecord[];
  households: HouseholdRecord[];
  notes: PrivateNote[];
  docs: VaultDocument[];
} | null {
  const raw = localStorage.getItem(`sarywet_cache_${uid}`);
  if (!raw) return null;
  return safeParse(raw, null);
}

export function persistCachedUserVault(
  uid: string,
  data: {
    nrcs: NrcRecord[];
    households: HouseholdRecord[];
    notes: PrivateNote[];
    docs: VaultDocument[];
  }
): void {
  try {
    localStorage.setItem(`sarywet_cache_${uid}`, JSON.stringify(data));
  } catch {
    // Ignore cache quota error
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`sarywet-eit::${pin}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
    reader.readAsDataURL(blob);
  });
}

export function estimateVaultStorage(docs: VaultDocument[]): number {
  return docs.reduce((sum, d) => sum + (d.sizeBytes || 0), 0);
}
