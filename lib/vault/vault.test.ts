/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

// In-memory mock for IndexedDB
class MockStore {
  data = new Map<string, any>();
  
  get(key: string) {
    const req = { onsuccess: null as any, onerror: null as any, result: this.data.get(key) };
    setTimeout(() => req.onsuccess && req.onsuccess(), 0);
    return req;
  }
  
  put(value: any, key?: string) {
    const k = key || value.id;
    this.data.set(k, value);
    const req = { onsuccess: null as any, onerror: null as any, result: k };
    setTimeout(() => req.onsuccess && req.onsuccess(), 0);
    return req;
  }
  
  delete(key: string) {
    this.data.delete(key);
    const req = { onsuccess: null as any, onerror: null as any, result: undefined };
    setTimeout(() => req.onsuccess && req.onsuccess(), 0);
    return req;
  }
  
  getAll() {
    const req = { onsuccess: null as any, onerror: null as any, result: Array.from(this.data.values()) };
    setTimeout(() => req.onsuccess && req.onsuccess(), 0);
    return req;
  }

  clear() {
    this.data.clear();
    const req = { onsuccess: null as any, onerror: null as any, result: undefined };
    setTimeout(() => req.onsuccess && req.onsuccess(), 0);
    return req;
  }
}

const keysStore = new MockStore();
const settingsStore = new MockStore();

const mockIndexedDB = {
  open: () => {
    const req = {
      onsuccess: null as any,
      onerror: null as any,
      onupgradeneeded: null as any,
      result: {
        objectStoreNames: {
          contains: (name: string) => name === 'keys' || name === 'settings'
        },
        transaction: (_stores: string | string[], _mode: string) => {
          const tx = {
            objectStore: (name: string) => {
              return name === 'keys' ? keysStore : settingsStore;
            },
            oncomplete: null as any,
            onerror: null as any
          };
          setTimeout(() => {
            if (tx.oncomplete) tx.oncomplete();
          }, 5);
          return tx;
        }
      }
    };
    setTimeout(() => {
      if (req.onsuccess) req.onsuccess();
    }, 5);
    return req;
  }
};

beforeAll(() => {
  // Setup window globals for browser environment simulation
  global.window = {
    crypto: global.crypto,
    indexedDB: mockIndexedDB as any
  } as any;
});

// Import vault after setting up browser polyfills
import { 
  getStorageMode, 
  setStorageMode, 
  addKey, 
  getActiveKey, 
  setActiveKey, 
  getKeysMetadata, 
  deleteKey,
  clearVault
} from './vault';

describe('Client Key Vault', () => {
  beforeEach(async () => {
    await clearVault();
  });

  it('should support session-only storage mode', async () => {
    await setStorageMode('session');
    expect(await getStorageMode()).toBe('session');

    const keyMeta = await addKey('groq', 'Session Key', 'gsk_abcdef1234567890abcdef1234567890abcdef1234');
    expect(keyMeta.maskedKey).toBe('gsk_••••1234');

    const activeKey = await getActiveKey('groq');
    expect(activeKey).toBe('gsk_abcdef1234567890abcdef1234567890abcdef1234');
  });

  it('should support standard IndexedDB storage mode', async () => {
    await setStorageMode('standard');
    expect(await getStorageMode()).toBe('standard');

    await addKey('groq', 'Standard Key', 'gsk_abcdef1234567890abcdef1234567890abcdef1234');
    
    // Check metadata retrieval (does not expose raw keys)
    const list = await getKeysMetadata('groq');
    expect(list.length).toBe(1);
    expect(list[0].maskedKey).toBe('gsk_••••1234');

    const activeKey = await getActiveKey('groq');
    expect(activeKey).toBe('gsk_abcdef1234567890abcdef1234567890abcdef1234');
  });

  it('should support active key toggles and deletions', async () => {
    await setStorageMode('standard');
    await addKey('groq', 'Key 1', 'gsk_keyone1234567890keyone1234567890keyone1234');
    const key2 = await addKey('groq', 'Key 2', 'gsk_keytwo1234567890keytwo1234567890keytwo1234');

    // First key added should automatically become active
    expect(await getActiveKey('groq')).toBe('gsk_keyone1234567890keyone1234567890keyone1234');

    // Switch active key
    await setActiveKey('groq', key2.id);
    expect(await getActiveKey('groq')).toBe('gsk_keytwo1234567890keytwo1234567890keytwo1234');

    // Delete active key -> active should rotate to sibling key
    await deleteKey(key2.id);
    expect(await getActiveKey('groq')).toBe('gsk_keyone1234567890keyone1234567890keyone1234');
  });
});
