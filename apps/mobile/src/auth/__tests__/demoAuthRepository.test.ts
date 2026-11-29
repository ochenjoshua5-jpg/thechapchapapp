import { DemoAuthRepository, DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';

class MemoryStorage implements KeyValueStorage {
  private values = new Map<string, string>();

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

describe('development-only synthetic session lifecycle', () => {
  it('signs in, persists a synthetic session for resume, and clears it on sign-out', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoAuthRepository(storage, true);
    const events: (string | null)[] = [];
    repository.subscribe((session) => events.push(session?.userId ?? null));

    expect(await repository.getSession()).toBeNull();

    const signedIn = await repository.signInWithDemo();
    expect(signedIn).toEqual({ userId: DEMO_USER_ID, isDemo: true });
    expect(await storage.getItem(DEMO_SESSION_KEY)).toBe(DEMO_USER_ID);

    const reopenedRepository = new DemoAuthRepository(storage, true);
    expect(await reopenedRepository.getSession()).toEqual(signedIn);
    expect(await reopenedRepository.getMyProfile()).toEqual({ userId: DEMO_USER_ID });

    await repository.signOut();
    expect(await reopenedRepository.getSession()).toBeNull();
    expect(events).toEqual([DEMO_USER_ID, null]);
  });

  it('refuses a fixture when the development gate is off', async () => {
    const repository = new DemoAuthRepository(new MemoryStorage(), false);

    expect(repository.demoLoginAvailable).toBe(false);
    await expect(repository.signInWithDemo()).rejects.toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
  });
});
