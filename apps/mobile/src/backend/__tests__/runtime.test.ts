import { createRuntimeRepositories } from '@/src/backend/runtime';
import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DEMO_UGC_STORAGE_KEY, DemoUgcRepository } from '@/src/ugc/demoRepository';
import { DemoConnectionsRepository } from '@/src/connections/demoRepository';
import { DemoSafetyRepository } from '@/src/safety/demoRepository';
import { DemoChatRepository } from '@/src/chat/demoRepository';
import { DisabledChatRepository } from '@/src/chat/disabledRepository';
import { LocalSupabaseChatRepository } from '@/src/chat/localSupabaseRepository';
import { DemoNotificationsRepository } from '@/src/notifications/demoRepository';
import { LocalSupabaseNotificationsRepository } from '@/src/notifications/localSupabaseRepository';
import { DisabledNotificationsRepository } from '@/src/notifications/disabledRepository';

class MemoryStorage implements KeyValueStorage {
  readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

describe('shared backend runtime selection', () => {
  it('uses EXPO_PUBLIC_BACKEND_MODE=demo for auth and data together without network configuration', () => {
    const repositories = createRuntimeRepositories({
      isDevelopmentBuild: true,
      platform: 'android',
      backendMode: 'demo',
    }, new MemoryStorage());

    expect(repositories.authRepository.mode).toBe('demo');
    expect(repositories.backendRepository.mode).toBe('demo');
    expect(repositories.onboardingRepository.mode).toBe('demo');
    expect(repositories.profileRepository.mode).toBe('demo');
    expect(repositories.ugcRepository).toBeInstanceOf(DemoUgcRepository);
    expect(repositories.connectionsRepository).toBeInstanceOf(DemoConnectionsRepository);
    expect(repositories.safetyRepository).toBeInstanceOf(DemoSafetyRepository);
    expect(repositories.chatRepository).toBeInstanceOf(DemoChatRepository);
    expect(repositories.notificationsRepository).toBeInstanceOf(DemoNotificationsRepository);
  });

  it('wires demo account deletion to clear a loaded UGC repository cache and its persisted store', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    const repositories = createRuntimeRepositories({
      isDevelopmentBuild: true,
      platform: 'android',
      backendMode: 'demo',
    }, storage, storage);

    await repositories.ugcRepository.createPost({
      body: 'A private post for deletion coverage.',
      idempotencyKey: '00000000-0000-4000-8000-000000000112',
    });
    await expect(repositories.ugcRepository.getMySubmissions()).resolves.toHaveLength(1);

    await repositories.profileRepository.deleteMyAccount();

    expect(storage.values.has(DEMO_UGC_STORAGE_KEY)).toBe(false);
    await expect(repositories.ugcRepository.getMySubmissions()).resolves.toEqual([]);
    expect(storage.values.has(DEMO_SESSION_KEY)).toBe(false);
  });

  it('uses unavailable repositories rather than demo when local settings are missing', () => {
    const repositories = createRuntimeRepositories({
      isDevelopmentBuild: true,
      platform: 'android',
      backendMode: 'local-supabase',
    }, new MemoryStorage());

    expect(repositories.authRepository.mode).toBe('unavailable');
    expect(repositories.backendRepository.mode).toBe('unavailable');
    expect(repositories.onboardingRepository.mode).toBe('unavailable');
    expect(repositories.profileRepository.mode).toBe('unavailable');
    expect(repositories.chatRepository).toBeInstanceOf(DisabledChatRepository);
    expect(repositories.notificationsRepository).toBeInstanceOf(DisabledNotificationsRepository);
    expect(repositories.backendRepository.configurationNotice).toContain('No demo data was loaded');
  });

  it('wires the Supabase chat repository and notifications when local Supabase is configured', () => {
    const repositories = createRuntimeRepositories({
      isDevelopmentBuild: true,
      platform: 'android',
      backendMode: 'local-supabase',
      supabaseUrl: 'http://127.0.0.1:54321',
      supabasePublishableKey: 'sb_publishable_local-test-key',
    }, new MemoryStorage());

    expect(repositories.authRepository.mode).toBe('local-supabase');
    expect(repositories.chatRepository).toBeInstanceOf(LocalSupabaseChatRepository);
    expect(repositories.notificationsRepository).toBeInstanceOf(LocalSupabaseNotificationsRepository);
  });
  it('wires hosted mode with signup closed by default', () => {
    const repos = createRuntimeRepositories({ isDevelopmentBuild: false, platform: 'web', backendMode: 'supabase',
      supabaseUrl: 'https://project.supabase.co', supabasePublishableKey: 'sb_publishable_public' }, new MemoryStorage());
    expect(repos.authRepository.mode).toBe('supabase');
    expect(repos.authRepository.canSignUp).toBe(false);
    expect(repos.backendRepository.mode).toBe('supabase');
  });

});
