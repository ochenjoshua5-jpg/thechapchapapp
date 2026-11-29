import type { KeyValueStorage } from '@/src/auth/storage';
import { OnboardingFailure, onboardingUnavailableFailure } from '@/src/onboarding/errors';
import {
  applyOnboardingFields,
  assertCanCompleteOnboarding,
  assertCanSaveOnboardingStep,
  createInitialOnboardingState,
  isOnboardingStep,
  parseOnboardingState,
  validateOnboardingFields,
} from '@/src/onboarding/validation';
import type { OnboardingRepository, OnboardingState, SaveOnboardingStepInput } from '@/src/onboarding/types';

export const DEMO_ONBOARDING_KEY_PREFIX = 'chapchap.onboarding.v1.';

/** Explicitly local-only onboarding progress for the development synthetic account. */
export class DemoOnboardingRepository implements OnboardingRepository {
  readonly mode = 'demo' as const;

  constructor(
    private readonly storage: KeyValueStorage,
    readonly configurationNotice: string | null = null,
  ) {}

  async getState(userId: string): Promise<OnboardingState> {
    const key = this.storageKey(userId);
    const raw = await this.storage.getItem(key);
    if (raw === null) {
      return createInitialOnboardingState();
    }

    try {
      return parseOnboardingState(JSON.parse(raw) as unknown);
    } catch {
      await this.storage.removeItem(key);
      return createInitialOnboardingState();
    }
  }

  async saveStep(userId: string, input: SaveOnboardingStepInput): Promise<OnboardingState> {
    if (!input || !isOnboardingStep(input.nextStep)) {
      throw new OnboardingFailure('INVALID_DATA', 'Choose a valid onboarding step.');
    }

    const fields = validateOnboardingFields(input.fields);
    const current = await this.getState(userId);
    const candidate = applyOnboardingFields(current, fields);
    assertCanSaveOnboardingStep(input.nextStep, candidate);

    const next: OnboardingState = {
      ...candidate,
      step: input.nextStep,
      isComplete: false,
      verificationStatus: 'pending',
    };
    await this.storage.setItem(this.storageKey(userId), JSON.stringify(next));
    return parseOnboardingState(next);
  }

  async complete(userId: string): Promise<OnboardingState> {
    const current = await this.getState(userId);
    assertCanCompleteOnboarding(current);
    if (current.isComplete) {
      return current;
    }

    const completed: OnboardingState = {
      ...current,
      isComplete: true,
      verificationStatus: 'pending',
    };
    await this.storage.setItem(this.storageKey(userId), JSON.stringify(completed));
    return parseOnboardingState(completed);
  }

  private storageKey(userId: string): string {
    if (typeof userId !== 'string' || userId.trim().length === 0 || userId.length > 128) {
      throw onboardingUnavailableFailure();
    }
    return `${DEMO_ONBOARDING_KEY_PREFIX}${userId}`;
  }
}
