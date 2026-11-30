import type { KeyValueStorage } from '@/src/auth/storage';
import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import { SELECTED_CAMPUS_KEY } from '@/src/backend/demoRepository';
import { DEMO_CHAT_STORAGE_KEY } from '@/src/chat/demoRepository';
import { DEMO_CONNECTIONS_STORAGE_KEY } from '@/src/connections/demoStorage';
import { DEMO_NOTIFICATIONS_STORAGE_KEY } from '@/src/notifications/demoData';
import { createInitialOnboardingState } from '@/src/onboarding/validation';
import { DEMO_ONBOARDING_KEY_PREFIX } from '@/src/onboarding/demoRepository';
import { DemoProfileRepository, DEMO_PROFILE_KEY_PREFIX } from '@/src/profile/demoRepository';
import { DEMO_SAFETY_STORAGE_KEY } from '@/src/safety/demoRepository';
import { DEMO_UGC_STORAGE_KEY, DemoUgcRepository } from '@/src/ugc/demoRepository';
import { getUgcComposerDraftKey } from '@/src/ugc/draftStorage';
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

  it('deletes all local demo account data, including a loaded UGC cache and composer draft', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    await storage.setItem(`${DEMO_PROFILE_KEY_PREFIX}${DEMO_USER_ID}`, JSON.stringify({ local: 'profile' }));
    await storage.setItem(`${DEMO_ONBOARDING_KEY_PREFIX}${DEMO_USER_ID}`, JSON.stringify({ local: 'onboarding' }));
    await storage.setItem(SELECTED_CAMPUS_KEY, 'bweyogerere');
    await storage.setItem(DEMO_SAFETY_STORAGE_KEY, JSON.stringify({ local: 'report and block state' }));
    await storage.setItem(DEMO_CONNECTIONS_STORAGE_KEY, JSON.stringify({ local: 'connection state' }));
    await storage.setItem(DEMO_CHAT_STORAGE_KEY, JSON.stringify({ local: 'synthetic messages' }));
    await storage.setItem(DEMO_NOTIFICATIONS_STORAGE_KEY, JSON.stringify({ local: 'read notice state' }));
    const composerDraftKey = getUgcComposerDraftKey(DEMO_USER_ID)!;
    const otherUserDraftKey = getUgcComposerDraftKey('another-local-user')!;
    await storage.setItem(composerDraftKey, JSON.stringify({ local: 'private draft' }));
    await storage.setItem(otherUserDraftKey, JSON.stringify({ local: 'another user draft' }));

    const ugcRepository = new DemoUgcRepository(storage);
    await ugcRepository.createPost({
      body: 'A private local demo submission.',
      idempotencyKey: '00000000-0000-4000-8000-000000000111',
    });
    await expect(ugcRepository.getMySubmissions()).resolves.toHaveLength(1);
    const repository = new DemoProfileRepository(
      storage,
      makeOnboardingRepository(),
      null,
      () => ugcRepository.clearLocalData(),
    );

    await repository.deleteMyAccount();

    const accountDataKeys = [
      `${DEMO_PROFILE_KEY_PREFIX}${DEMO_USER_ID}`,
      `${DEMO_ONBOARDING_KEY_PREFIX}${DEMO_USER_ID}`,
      SELECTED_CAMPUS_KEY,
      DEMO_SESSION_KEY,
      DEMO_UGC_STORAGE_KEY,
      DEMO_SAFETY_STORAGE_KEY,
      DEMO_CONNECTIONS_STORAGE_KEY,
      DEMO_CHAT_STORAGE_KEY,
      DEMO_NOTIFICATIONS_STORAGE_KEY,
      composerDraftKey,
    ];
    for (const key of accountDataKeys) {
      expect(storage.values.has(key)).toBe(false);
    }
    expect(storage.values.has(otherUserDraftKey)).toBe(true);
    await expect(ugcRepository.getMySubmissions()).resolves.toEqual([]);
    await expect(repository.getMyProfile()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });

  it('does not allow profile reads or deletion without the active demo session', async () => {
    const repository = new DemoProfileRepository(new MemoryStorage(), makeOnboardingRepository());
    await expect(repository.getMyProfile()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
    await expect(repository.deleteMyAccount()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });
});
