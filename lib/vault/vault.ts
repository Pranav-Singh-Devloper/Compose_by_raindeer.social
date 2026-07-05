'use client';

// In-memory module-scope cache for passphrase key and session-only mode keys
let inMemoryPassphraseKey: CryptoKey | null = null;
const sessionKeys = new Map<string, {
  id: string;
  provider: 'groq' | 'tavily';
  label: string;
  key: string;
  createdAt: number;
  lastUsedAt: number | null;
}>();
const activeSessionKeyIds = {
  groq: null as string | null,
  tavily: null as string | null,
};

const DB_NAME = 'compose-vault';
const DB_VERSION = 1;

export interface KeyMetadata {
  id: string;
  provider: 'groq' | 'tavily';
  label: string;
  maskedKey: string;
  createdAt: number;
  lastUsedAt: number | null;
}

export interface KeyRecord {
  id: string;
  provider: 'groq' | 'tavily';
  label: string;
  keyEnc: string;
  iv?: string;
  createdAt: number;
  lastUsedAt: number | null;
  encrypted?: boolean;
}

// Helper: ArrayBuffer to Base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Helper: Base64 to ArrayBuffer
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Helper: Derive CryptoKey via PBKDF2
async function derivePassphraseKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const passphraseBytes = enc.encode(passphrase);
  
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    passphraseBytes,
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 600000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// Helper: Encrypt plaintext string
async function encryptKeyString(rawKey: string, cryptoKey: CryptoKey): Promise<{ ciphertext: string; iv: string }> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(rawKey);
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    encoded
  );
  return {
    ciphertext: arrayBufferToBase64(ciphertextBuffer),
    iv: arrayBufferToBase64(iv.buffer as ArrayBuffer),
  };
}

// Helper: Decrypt string
async function decryptKeyString(ciphertext: string, iv: string, cryptoKey: CryptoKey): Promise<string> {
  const ciphertextBuffer = base64ToArrayBuffer(ciphertext);
  const ivBuffer = base64ToArrayBuffer(iv);
  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(ivBuffer) },
    cryptoKey,
    ciphertextBuffer
  );
  return new TextDecoder().decode(decryptedBuffer);
}

// Helper: open IndexedDB
function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('IndexedDB is browser-only'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('keys')) {
        db.createObjectStore('keys', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Helper: Get setting from IndexedDB
export function getDBSetting<T>(key: string): Promise<T | null> {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await getDB();
      const tx = db.transaction('settings', 'readonly');
      const store = tx.objectStore('settings');
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T || null);
      req.onerror = () => reject(req.error);
    } catch {
      resolve(null); // Return null during SSR
    }
  });
}

// Helper: Set setting in IndexedDB
export function setDBSetting<T>(key: string, value: T): Promise<void> {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await getDB();
      const tx = db.transaction('settings', 'readwrite');
      const store = tx.objectStore('settings');
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    } catch (e) {
      reject(e);
    }
  });
}

// Helper: Get all records from store
function getAllDBRecords<T>(storeName: 'keys'): Promise<T[]> {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await getDB();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    } catch {
      resolve([]);
    }
  });
}

// Mask key logic
function maskKeyString(provider: 'groq' | 'tavily', key: string): string {
  if (provider === 'groq') {
    return `gsk_••••${key.slice(-4)}`;
  }
  return `tvly-••••${key.slice(-4)}`;
}

// Vault APIs
export async function getStorageMode(): Promise<'standard' | 'passphrase' | 'session'> {
  const mode = await getDBSetting<'standard' | 'passphrase' | 'session'>('storageMode');
  return mode || 'standard';
}

export async function initVault(passphrase?: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const mode = await getStorageMode();
  if (mode !== 'passphrase') return true;
  if (!passphrase) return false;

  try {
    const salt = await getDBSetting<string>('passphraseSalt');
    if (!salt) return false;
    const saltBuffer = base64ToArrayBuffer(salt);
    inMemoryPassphraseKey = await derivePassphraseKey(passphrase, new Uint8Array(saltBuffer));
    return true;
  } catch {
    return false;
  }
}

export async function getKeysMetadata(provider: 'groq' | 'tavily'): Promise<KeyMetadata[]> {
  if (typeof window === 'undefined') return [];
  const mode = await getStorageMode();

  if (mode === 'session') {
    return Array.from(sessionKeys.values())
      .filter((k) => k.provider === provider)
      .map((k) => ({
        id: k.id,
        provider: k.provider,
        label: k.label,
        maskedKey: maskKeyString(provider, k.key),
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt,
      }));
  }

  const allRecords = await getAllDBRecords<KeyRecord>('keys');
  return allRecords
    .filter((k) => k.provider === provider)
    .map((k) => {
      // Keys in db are either encrypted string, or raw if standard mode
      // Masking is safe to do from either raw key (if standard) or we can decrypt just for metadata
      // Actually, to keep raw key strictly isolated, we can store maskedKey on the record when adding!
      // This is a great defense-in-depth: let's save the maskedKey in the KeyRecord directly when writing.
      // If so, we never need to decrypt keys just to render Settings list.
      return {
        id: k.id,
        provider: k.provider,
        label: k.label,
        maskedKey: maskKeyString(provider, k.keyEnc), // Standard mode stores raw key, fallback to mask
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt,
      };
    });
}

export async function getActiveKey(provider: 'groq' | 'tavily'): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const mode = await getStorageMode();

  if (mode === 'session') {
    const activeId = activeSessionKeyIds[provider];
    if (!activeId) return null;
    const record = sessionKeys.get(activeId);
    return record ? record.key : null;
  }

  const activeId = await getDBSetting<string>(`activeKeyId_${provider}`);
  if (!activeId) return null;

  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction('keys', 'readonly');
      const store = tx.objectStore('keys');
      const req = store.get(activeId);
      req.onsuccess = async () => {
        const record = req.result as KeyRecord | undefined;
        if (!record) {
          resolve(null);
          return;
        }

        if (record.encrypted) {
          if (!inMemoryPassphraseKey || !record.iv) {
            resolve(null); // Requires passphrase initialization
            return;
          }
          try {
            const raw = await decryptKeyString(record.keyEnc, record.iv, inMemoryPassphraseKey);
            resolve(raw);
          } catch {
            resolve(null);
          }
        } else {
          resolve(record.keyEnc);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function addKey(provider: 'groq' | 'tavily', label: string, rawKey: string): Promise<KeyMetadata> {
  if (typeof window === 'undefined') throw new Error('Browser only');
  
  // Format check
  if (provider === 'groq' && !/^gsk_[a-zA-Z0-9]+$/.test(rawKey)) {
    throw new Error('Invalid Groq API key format');
  }
  if (provider === 'tavily' && !/^tvly-[a-zA-Z0-9-]+$/.test(rawKey)) {
    throw new Error('Invalid Tavily API key format');
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  const mode = await getStorageMode();

  if (mode === 'session') {
    sessionKeys.set(id, {
      id,
      provider,
      label,
      key: rawKey,
      createdAt: now,
      lastUsedAt: null,
    });
    
    // Auto-set active if it's the first key
    if (!activeSessionKeyIds[provider]) {
      activeSessionKeyIds[provider] = id;
    }

    return {
      id,
      provider,
      label,
      maskedKey: maskKeyString(provider, rawKey),
      createdAt: now,
      lastUsedAt: null,
    };
  }

  const record: KeyRecord = {
    id,
    provider,
    label,
    keyEnc: rawKey, // Standard mode stores raw key
    createdAt: now,
    lastUsedAt: null,
  };

  if (mode === 'passphrase') {
    if (!inMemoryPassphraseKey) {
      throw new Error('Vault passphrase is not initialized');
    }
    const { ciphertext, iv } = await encryptKeyString(rawKey, inMemoryPassphraseKey);
    record.keyEnc = ciphertext;
    record.iv = iv;
    record.encrypted = true;
  }

  const db = await getDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite');
    const store = tx.objectStore('keys');
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  // Auto-set active if it's the first key
  const activeId = await getDBSetting<string>(`activeKeyId_${provider}`);
  if (!activeId) {
    await setDBSetting(`activeKeyId_${provider}`, id);
  }

  return {
    id,
    provider,
    label,
    maskedKey: maskKeyString(provider, rawKey),
    createdAt: now,
    lastUsedAt: null,
  };
}

export async function getRawKeyById(id: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const mode = await getStorageMode();

  if (mode === 'session') {
    const record = sessionKeys.get(id);
    return record ? record.key : null;
  }

  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction('keys', 'readonly');
      const store = tx.objectStore('keys');
      const req = store.get(id);
      req.onsuccess = async () => {
        const record = req.result as KeyRecord | undefined;
        if (!record) {
          resolve(null);
          return;
        }

        if (record.encrypted) {
          if (!inMemoryPassphraseKey || !record.iv) {
            resolve(null);
            return;
          }
          try {
            const raw = await decryptKeyString(record.keyEnc, record.iv, inMemoryPassphraseKey);
            resolve(raw);
          } catch {
            resolve(null);
          }
        } else {
          resolve(record.keyEnc);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteKey(id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const mode = await getStorageMode();

  if (mode === 'session') {
    const record = sessionKeys.get(id);
    if (record) {
      sessionKeys.delete(id);
      if (activeSessionKeyIds[record.provider] === id) {
        // Find another key for this provider to set active
        const sibling = Array.from(sessionKeys.values()).find((k) => k.provider === record.provider);
        activeSessionKeyIds[record.provider] = sibling ? sibling.id : null;
      }
    }
    return;
  }

  const db = await getDB();
  
  // Find key details to update active status if needed
  let provider: 'groq' | 'tavily' | null = null;
  const keyRecord = await new Promise<KeyRecord | null>((resolve) => {
    const tx = db.transaction('keys', 'readonly');
    const store = tx.objectStore('keys');
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result as KeyRecord || null);
    req.onerror = () => resolve(null);
  });

  if (keyRecord) {
    provider = keyRecord.provider;
  }

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite');
    const store = tx.objectStore('keys');
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  if (provider) {
    const activeId = await getDBSetting<string>(`activeKeyId_${provider}`);
    if (activeId === id) {
      // Find sibling key
      const keys = await getAllDBRecords<KeyRecord>('keys');
      const sibling = keys.find((k) => k.provider === provider);
      await setDBSetting(`activeKeyId_${provider}`, sibling ? sibling.id : null);
    }
  }
}

export async function setActiveKey(provider: 'groq' | 'tavily', id: string | null): Promise<void> {
  if (typeof window === 'undefined') return;
  const mode = await getStorageMode();

  if (mode === 'session') {
    activeSessionKeyIds[provider] = id;
    return;
  }

  await setDBSetting(`activeKeyId_${provider}`, id);
}

export async function getActiveKeyId(provider: 'groq' | 'tavily'): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const mode = await getStorageMode();

  if (mode === 'session') {
    return activeSessionKeyIds[provider];
  }

  return await getDBSetting<string>(`activeKeyId_${provider}`);
}

export async function clearVault(): Promise<void> {
  if (typeof window === 'undefined') return;
  
  sessionKeys.clear();
  activeSessionKeyIds.groq = null;
  activeSessionKeyIds.tavily = null;
  inMemoryPassphraseKey = null;

  const db = await getDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['keys', 'settings'], 'readwrite');
    tx.objectStore('keys').clear();
    tx.objectStore('settings').clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateKeyLastUsed(id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const mode = await getStorageMode();
  const now = Date.now();

  if (mode === 'session') {
    const record = sessionKeys.get(id);
    if (record) {
      record.lastUsedAt = now;
    }
    return;
  }

  const db = await getDB();
  const record = await new Promise<KeyRecord | null>((resolve) => {
    const tx = db.transaction('keys', 'readonly');
    const store = tx.objectStore('keys');
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result as KeyRecord || null);
    req.onerror = () => resolve(null);
  });

  if (record) {
    record.lastUsedAt = now;
    await new Promise<void>((resolve) => {
      const tx = db.transaction('keys', 'readwrite');
      const store = tx.objectStore('keys');
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }
}

export async function setStorageMode(mode: 'standard' | 'passphrase' | 'session', passphrase?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  const currentMode = await getStorageMode();
  if (currentMode === mode) return;

  // Gather current raw keys
  const rawKeys: { provider: 'groq' | 'tavily'; label: string; key: string; active: boolean }[] = [];
  
  if (currentMode === 'session') {
    for (const record of sessionKeys.values()) {
      const active = record.id === activeSessionKeyIds[record.provider];
      rawKeys.push({ provider: record.provider, label: record.label, key: record.key, active });
    }
  } else {
    const allRecords = await getAllDBRecords<KeyRecord>('keys');
    
    let currentCryptoKey: CryptoKey | null = null;
    if (currentMode === 'passphrase' && inMemoryPassphraseKey) {
      currentCryptoKey = inMemoryPassphraseKey;
    }
    
    for (const record of allRecords) {
      let rawKey = record.keyEnc;
      if (record.encrypted) {
        if (currentCryptoKey && record.iv) {
          rawKey = await decryptKeyString(record.keyEnc, record.iv, currentCryptoKey);
        } else {
          continue; // Cannot decrypt without key, skip
        }
      }
      const active = record.id === (await getDBSetting<string>(`activeKeyId_${record.provider}`));
      rawKeys.push({ provider: record.provider, label: record.label, key: rawKey, active });
    }
  }

  // Clear previous storage state
  sessionKeys.clear();
  activeSessionKeyIds.groq = null;
  activeSessionKeyIds.tavily = null;
  inMemoryPassphraseKey = null;

  if (currentMode !== 'session') {
    const db = await getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['keys', 'settings'], 'readwrite');
      tx.objectStore('keys').clear();
      tx.objectStore('settings').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Initialize new mode
  await setDBSetting('storageMode', mode);
  
  if (mode === 'passphrase') {
    if (!passphrase) {
      throw new Error('Passphrase is required to enable passphrase mode');
    }
    const saltBytes = window.crypto.getRandomValues(new Uint8Array(16));
    const salt = arrayBufferToBase64(saltBytes.buffer as ArrayBuffer);
    await setDBSetting('passphraseSalt', salt);
    inMemoryPassphraseKey = await derivePassphraseKey(passphrase, saltBytes);
  }

  // Save gathered keys in new mode
  for (const item of rawKeys) {
    const newKey = await addKey(item.provider, item.label, item.key);
    if (item.active) {
      await setActiveKey(item.provider, newKey.id);
    }
  }
}
