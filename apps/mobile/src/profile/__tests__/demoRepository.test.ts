import type { KeyValueStorage } from '@/src/auth/storage';
import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import { SELECTED_CAMPUS_KEY } from '@/src/backend/demoRepository';
import { createInitialOnboardingState } from '@/src/onboarding/validation';
import { DEMO_ONBOARDING_KEY_PREFIX } from '@/src/onboarding/demoRepository';
import { DemoProfileRepository, DEMO_PROFILE_KEY_PREFIX } from '@/src/profile/demoRepository';
import type { OnboardingRepository } from '@/src/onboarding/types';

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

function makeOnboardingRepository(): OnboardingRepository {
  return {
    mode: 'demo',
    configurationNotice: null,
    getState: jest.fn().mockResolvedValue({
      ...createInitialOnboardingState(),
      step: 'welcome',
      isComplete: true,
      campusSlug: 'bweyogerere',
      consentState: 'accepted',
      consentVersion: 'chapchap-onboarding-notice-v1',
      displayName: 'Ayo Demo',
      bio: null,
      interestSlugs: ['music'],
    }),
    saveStep: jest.fn(),
    complete: jest.fn(),
  };
}

describe('local demo profile repository', () => {
  it('uses restricted and opt-out defaults while exposing only private personal milestones', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    const repository = new DemoProfileRepository(storage, makeOnboardingRepository());

    await expect(repository.getMyProfile()).resolves.toMatchObject({
      displayName: 'Ayo Demo',
      campusSlug: 'bweyogerere',
      profileVisibility: 'restricted',
      showCampus: false,
      showInterests: false,
      inAppNotifications: { campusUpdates: false, profileTips: false },
      privateBadges: [{ key: 'curious-mind' }],
    });
  });

  it('persists allow-listed profile changes only under the signed-in synthetic account', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    const repository = new DemoProfileRepository(storage, makeOnboardingRepository());

    await repository.updateMyProfile({
      displayName: 'Ayo M.',
      bio: 'I like quiet reading time.',
      profileVisibility: 'campus',
      inAppNotifications: { profileTips: true },
    });

    const saved = await repository.getMyProfile();
    expect(saved).toMatchObject({
      displayName: 'Ayo M.',
      bio: 'I like quiet reading time.',
      profileVisibility: 'campus',
      inAppNotifications: { campusUpdates: false, profileTips: true },
    });
    expect(storage.values.has(`${DEMO_PROFILE_KEY_PREFIX}${DEMO_USER_ID}`)).toBe(true);
  });

  it('deletes demo profile, onboarding, campus filter, and the local demo session', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    await storage.setItem(`${DEMO_PROFILE_KEY_PREFIX}${DEMO_USER_ID}`, JSON.stringify({ local: 'profile' }));
    await storage.setItem(`${DEMO_ONBOARDING_KEY_PREFIX}${DEMO_USER_ID}`, JSON.stringify({ local: 'onboarding' }));
    await storage.setItem(SELECTED_CAMPUS_KEY, 'bweyogerere');
    const repository = new DemoProfileRepository(storage, makeOnboardingRepository());

    await repository.deleteMyAccount();

    expect(storage.values.has(`${DEMO_PROFILE_KEY_PREFIX}${DEMO_USER_ID}`)).toBe(false);
    expect(storage.values.has(`${DEMO_ONBOARDING_KEY_PREFIX}${DEMO_USER_ID}`)).toBe(false);
    expect(storage.values.has(SELECTED_CAMPUS_KEY)).toBe(false);
    expect(storage.values.has(DEMO_SESSION_KEY)).toBe(false);
    await expect(repository.getMyProfile()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });

  it('does not allow profile reads or deletion without the active demo session', async () => {
    const repository = new DemoProfileRepository(new MemoryStorage(), makeOnboardingRepository());
    await expect(repository.getMyProfile()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
    await expect(repository.deleteMyAccount()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });
});
