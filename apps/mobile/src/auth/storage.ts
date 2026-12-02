import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

const browserStorage: KeyValueStorage = {
  async getItem(key) {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  },
  async setItem(key, value) {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  },
  async removeItem(key) {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  },
};

/** Each chunk is at most 1600 UTF-8 bytes, including for four-byte Unicode code points.
 * A manifest is switched only after every new chunk is written, preserving the old
 * session if a write fails. Legacy unchunked SecureStore values remain readable. */
export function createChunkedSecureStorage(store: KeyValueStorage): KeyValueStorage {
  type Manifest = { generation: string; count: number };
  const queues = new Map<string, Promise<unknown>>();
  const manifestKey = (key: string) => `${key}.chunks`;
  const chunkKey = (key: string, manifest: Manifest, index: number) => `${key}.chunk.${manifest.generation}.${index}`;
  const readManifest = async (key: string): Promise<Manifest | null> => {
    const raw = await store.getItem(manifestKey(key));
    if (raw === null) return null;
    let value: Manifest;
    try { value = JSON.parse(raw) as Manifest; } catch { throw new Error('Invalid secure storage manifest'); }
    if (!value || !/^[a-z0-9]+$/.test(value.generation) || !Number.isSafeInteger(value.count) || value.count < 1 || value.count > 10000) {
      throw new Error('Invalid secure storage manifest');
    }
    return value;
  };
  const cleanup = async (key: string, manifest: Manifest) => {
    for (let i = 0; i < manifest.count; i++) await store.removeItem(chunkKey(key, manifest, i));
  };
  const serial = <T,>(key: string, action: () => Promise<T>): Promise<T> => {
    const previous = queues.get(key) ?? Promise.resolve();
    const operation = previous.catch(() => undefined).then(action);
    queues.set(key, operation);
    void operation.finally(() => { if (queues.get(key) === operation) queues.delete(key); }).catch(() => undefined);
    return operation;
  };
  return {
    getItem: (key) => serial(key, async () => {
      const manifest = await readManifest(key);
      if (!manifest) return store.getItem(key);
      const chunks: string[] = [];
      for (let i = 0; i < manifest.count; i++) {
        const value = await store.getItem(chunkKey(key, manifest, i));
        if (value === null) throw new Error('Missing secure storage chunk');
        chunks.push(value);
      }
      return chunks.join('');
    }),
    setItem: (key, value) => serial(key, async () => {
      const old = await readManifest(key);
      const points = Array.from(value);
      const chunks: string[] = [];
      for (let i = 0; i < points.length; i += 400) chunks.push(points.slice(i, i + 400).join(''));
      if (!chunks.length) chunks.push('');
      if (chunks.length > 10000) throw new Error('Secure storage value too large');
      const manifest = { generation: `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`, count: chunks.length };
      try {
        for (let i = 0; i < chunks.length; i++) await store.setItem(chunkKey(key, manifest, i), chunks[i]);
        await store.setItem(manifestKey(key), JSON.stringify(manifest));
      } catch (error) {
        await cleanup(key, manifest).catch(() => undefined);
        throw error;
      }
      // Cleanup is best effort after commit; the current manifest is authoritative.
      if (old) await cleanup(key, old).catch(() => undefined);
      await store.removeItem(key).catch(() => undefined);
    }),
    removeItem: (key) => serial(key, async () => {
      const old = await readManifest(key);
      await store.removeItem(key);
      if (old) {
        await cleanup(key, old);
        await store.removeItem(manifestKey(key));
      }
    }),
  };
}

const nativeSecureStorage = createChunkedSecureStorage({
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
});

/** Supabase refresh tokens and the demo's non-secret session marker are persisted locally only. */
export const authStorage: KeyValueStorage = Platform.OS === 'web' ? browserStorage : nativeSecureStorage;

/** Non-secret app state may exceed SecureStore's native value limit. */
export const appDataStorage: KeyValueStorage = Platform.OS === 'web' ? browserStorage : AsyncStorage;
