import AsyncStorage from '@react-native-async-storage/async-storage';
import { appDataStorage, type KeyValueStorage } from '@/src/auth/storage';
import { DEMO_SESSION_KEY } from '@/src/auth/demoAuthRepository';
import { createRuntimeRepositories } from '@/src/backend/runtime';
import { DEMO_CHAT_FIXTURES } from '@/src/chat/demoData';
import { DEMO_CHAT_STORAGE_KEY } from '@/src/chat/demoRepository';
import { DEMO_UGC_STORAGE_KEY } from '@/src/ugc/demoRepository';

class SecureLimitStorage implements KeyValueStorage {
  readonly values = new Map<string, string>();
  async getItem(key: string) { return this.values.get(key) ?? null; }
  async setItem(key: string, value: string) {
    if (value.length > 2048) throw new Error('SecureStore limit exceeded');
    this.values.set(key, value);
  }
  async removeItem(key: string) { this.values.delete(key); }
}

const environment = { isDevelopmentBuild: false, platform: 'android' as const, backendMode: 'demo', allowPreviewDemo: 'true' };
const id = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

describe('native app data storage integration', () => {
  beforeEach(async () => { await AsyncStorage.clear(); });

  it('persists and reloads large chat and poll state without sending it to secure storage', async () => {
    const secure = new SecureLimitStorage();
    const runtime = createRuntimeRepositories(environment, secure, appDataStorage);
    await runtime.authRepository.signInWithDemo();
    const incoming = (await runtime.connectionsRepository.getConnections()).incoming;
    const ari = incoming.find((entry) => entry.displayName === 'Ari Example');
    if (!ari) throw new Error('missing synthetic connection');
    await runtime.connectionsRepository.acceptRequest({ requestId: ari.requestId, idempotencyKey: id(1) });
    for (let i = 0; i < 30; i++) {
      await runtime.chatRepository.sendMessage({
        conversationId: DEMO_CHAT_FIXTURES[0]!.conversationId,
        body: `Message ${i}: ${'synthetic conversation '.repeat(8)}`.trim(),
        idempotencyKey: id(i + 2),
      });
    }
    for (let i = 0; i < 12; i++) {
      await runtime.ugcRepository.createPoll({
        prompt: `Poll ${i}: ${'synthetic question '.repeat(5)}`.trim(),
        options: ['First option', 'Second option'], idempotencyKey: id(i + 100),
      });
    }
    expect((await appDataStorage.getItem(DEMO_CHAT_STORAGE_KEY))!.length).toBeGreaterThan(4096);
    expect((await appDataStorage.getItem(DEMO_UGC_STORAGE_KEY))!.length).toBeGreaterThan(4096);
    expect([...secure.values.keys()]).toEqual([DEMO_SESSION_KEY]);
    expect(await appDataStorage.getItem(DEMO_SESSION_KEY)).toBeNull();

    const reopened = createRuntimeRepositories(environment, secure, appDataStorage);
    expect((await reopened.chatRepository.getConversation(DEMO_CHAT_FIXTURES[0]!.conversationId)).messages
      .filter((message) => message.body.startsWith('Message '))).toHaveLength(30);
    expect(await reopened.ugcRepository.getMySubmissions()).toHaveLength(12);
    await runtime.authRepository.signOut();
    expect(secure.values.size).toBe(0);
    expect(await appDataStorage.getItem(DEMO_CHAT_STORAGE_KEY)).toBeNull();
    expect(await appDataStorage.getItem(DEMO_UGC_STORAGE_KEY)).toBeNull();
    await runtime.authRepository.signInWithDemo();
    expect(await runtime.ugcRepository.getMySubmissions()).toEqual([]);
  });

  it('uses the resolved release configuration even when the global development flag is false', async () => {
    const globals = globalThis as typeof globalThis & { __DEV__: boolean };
    const previous = globals.__DEV__;
    globals.__DEV__ = false;
    try {
      const secure = new SecureLimitStorage();
      const blocked = createRuntimeRepositories({ ...environment, allowPreviewDemo: undefined }, secure, appDataStorage);
      expect(blocked.authRepository.mode).toBe('unavailable');
      const preview = createRuntimeRepositories(environment, secure, appDataStorage);
      expect(preview.authRepository.demoLoginAvailable).toBe(true);
      await expect(preview.authRepository.signInWithDemo()).resolves.toMatchObject({ isDemo: true });
      await preview.authRepository.signOut();
    } finally {
      globals.__DEV__ = previous;
    }
  });

  it('deletes both secure session and app data on account deletion', async () => {
    const secure = new SecureLimitStorage();
    const runtime = createRuntimeRepositories(environment, secure, appDataStorage);
    await runtime.authRepository.signInWithDemo();
    await runtime.ugcRepository.createPost({ body: 'Delete me', idempotencyKey: id(400) });
    await runtime.profileRepository.deleteMyAccount();
    expect(secure.values.size).toBe(0);
    expect(await appDataStorage.getItem(DEMO_UGC_STORAGE_KEY)).toBeNull();
    expect(await runtime.ugcRepository.getMySubmissions()).toEqual([]);
  });
});
