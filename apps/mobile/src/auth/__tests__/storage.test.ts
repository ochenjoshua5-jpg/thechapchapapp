import { createChunkedSecureStorage, type KeyValueStorage } from '@/src/auth/storage';

function memory() {
  const values = new Map<string, string>();
  const store: KeyValueStorage = {
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) {
      if (new TextEncoder().encode(value).length > 2048) throw new Error('native limit');
      values.set(key, value);
    },
    async removeItem(key) { values.delete(key); },
  };
  return { values, store };
}

test('stores, replaces and removes a multi-byte session over 2KB', async () => {
  const { values, store } = memory();
  const storage = createChunkedSecureStorage(store);
  const session = '🔐é'.repeat(1600);
  await storage.setItem('session', session);
  expect(await storage.getItem('session')).toBe(session);
  await storage.setItem('session', 'short');
  expect(await storage.getItem('session')).toBe('short');
  await storage.removeItem('session');
  expect(await storage.getItem('session')).toBeNull();
  expect(values.size).toBe(0);
});

test('reads legacy values and retains old session on failed chunk write', async () => {
  const { store } = memory();
  await store.setItem('session', 'legacy');
  const storage = createChunkedSecureStorage(store);
  expect(await storage.getItem('session')).toBe('legacy');
  await storage.setItem('session', 'old');
  const original = store.setItem;
  store.setItem = async (key, value) => {
    if (key.includes('.chunk.')) throw new Error('write failed');
    return original(key, value);
  };
  await expect(storage.setItem('session', 'new'.repeat(1000))).rejects.toThrow('write failed');
  expect(await storage.getItem('session')).toBe('old');
});
