import { createRuntimeRepositories } from '@/src/backend/runtime';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoUgcRepository } from '@/src/ugc/demoRepository';
import { DemoConnectionsRepository } from '@/src/connections/demoRepository';
import { DemoSafetyRepository } from '@/src/safety/demoRepository';

class MemoryStorage implements KeyValueStorage {
  async getItem() {
    return null;
  }

  async setItem() {
    return undefined;
  }

  async removeItem() {
    return undefined;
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
  });

  it('keeps local Supabase optional and selects the offline demo if local settings are missing', () => {
    const repositories = createRuntimeRepositories({
      isDevelopmentBuild: true,
      platform: 'android',
      backendMode: 'local-supabase',
    }, new MemoryStorage());

    expect(repositories.authRepository.mode).toBe('demo');
    expect(repositories.backendRepository.mode).toBe('demo');
    expect(repositories.onboardingRepository.mode).toBe('demo');
    expect(repositories.profileRepository.mode).toBe('demo');
    expect(repositories.backendRepository.configurationNotice).toContain('Falling back to offline synthetic demo data');
  });
});
