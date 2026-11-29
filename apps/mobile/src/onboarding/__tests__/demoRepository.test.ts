import { DemoOnboardingRepository, DEMO_ONBOARDING_KEY_PREFIX } from '@/src/onboarding/demoRepository';
import { OnboardingFailure } from '@/src/onboarding/errors';
import type { KeyValueStorage } from '@/src/auth/storage';
import { ONBOARDING_CONSENT_VERSION } from '@/src/onboarding/types';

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

const USER_ID = '00000000-0000-4000-8000-000000000004';

describe('synthetic local onboarding repository', () => {
  it('persists consent, allow-listed fields, current step, and restricted defaults across repository instances', async () => {
    const storage = new MemoryStorage();
    const first = new DemoOnboardingRepository(storage);

    expect(await first.getState(USER_ID)).toMatchObject({
      step: 'campus',
      isComplete: false,
      consentState: 'pending',
      consentVersion: null,
      profileVisibility: 'restricted',
      verificationStatus: 'pending',
    });

    await first.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: 'namugongo' } });
    await first.saveStep(USER_ID, {
      nextStep: 'profile',
      fields: { consentState: 'accepted', consentVersion: ONBOARDING_CONSENT_VERSION },
    });
    await first.saveStep(USER_ID, {
      nextStep: 'interests',
      fields: { displayName: 'Ayo Demo', pronouns: 'they-them', bio: 'Synthetic profile only.' },
    });
    await first.saveStep(USER_ID, { nextStep: 'privacy', fields: { interestSlugs: ['music', 'reading'] } });

    expect(await storage.getItem(`${DEMO_ONBOARDING_KEY_PREFIX}${USER_ID}`)).not.toContain('dateOfBirth');
    const reopened = new DemoOnboardingRepository(storage);
    expect(await reopened.getState(USER_ID)).toMatchObject({
      step: 'privacy',
      campusSlug: 'namugongo',
      consentState: 'accepted',
      consentVersion: ONBOARDING_CONSENT_VERSION,
      displayName: 'Ayo Demo',
      pronouns: 'they-them',
      bio: 'Synthetic profile only.',
      interestSlugs: ['music', 'reading'],
      profileVisibility: 'restricted',
      verificationStatus: 'pending',
    });

    await reopened.saveStep(USER_ID, { nextStep: 'welcome', fields: { profileVisibility: 'restricted' } });
    const completed = await reopened.complete(USER_ID);
    expect(completed).toMatchObject({ isComplete: true, verificationStatus: 'pending' });
  });

  it('keeps progress isolated by synthetic account key', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoOnboardingRepository(storage);

    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: 'lugazi' } });

    expect((await repository.getState(USER_ID)).campusSlug).toBe('lugazi');
    expect((await repository.getState('another-synthetic-user')).campusSlug).toBeNull();
  });

  it('rejects unsupported age, role, and verification keys at runtime', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    const unsafeFields = [
      { age: 17 },
      { campusRole: 'admin' },
      { isVerified: true },
      { verificationStatus: 'verified' },
    ];

    for (const fields of unsafeFields) {
      await expect(repository.saveStep(USER_ID, {
        nextStep: 'campus',
        fields: fields as never,
      })).rejects.toBeInstanceOf(OnboardingFailure);
    }
    expect((await repository.getState(USER_ID)).verificationStatus).toBe('pending');
  });

  it('does not let a client skip campus, consent, or profile prerequisites', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());

    await expect(repository.saveStep(USER_ID, { nextStep: 'profile', fields: {} }))
      .rejects.toMatchObject({ code: 'NOT_READY' });
    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: 'bweyogerere' } });
    await expect(repository.saveStep(USER_ID, { nextStep: 'profile', fields: {} }))
      .rejects.toMatchObject({ code: 'NOT_READY' });
  });

  it('clears malformed local state rather than trusting stored flags', async () => {
    const storage = new MemoryStorage();
    const key = `${DEMO_ONBOARDING_KEY_PREFIX}${USER_ID}`;
    await storage.setItem(key, JSON.stringify({
      step: 'welcome',
      isComplete: true,
      campusSlug: 'namugongo',
      consentState: 'accepted',
      consentVersion: ONBOARDING_CONSENT_VERSION,
      displayName: 'Ayo Demo',
      pronouns: null,
      bio: null,
      interestSlugs: [],
      profileVisibility: 'campus',
      verificationStatus: 'verified',
    }));

    const state = await new DemoOnboardingRepository(storage).getState(USER_ID);
    expect(state.verificationStatus).toBe('pending');
    expect(state.step).toBe('campus');
    expect(state.isComplete).toBe(false);
    expect(await storage.getItem(key)).toBeNull();
  });
});
