import { onboardingUnavailableFailure } from '@/src/onboarding/errors';
import type { OnboardingRepository, OnboardingState, SaveOnboardingStepInput } from '@/src/onboarding/types';

export class UnavailableOnboardingRepository implements OnboardingRepository {
  readonly mode = 'unavailable' as const;

  constructor(readonly configurationNotice: string | null) {}

  async getState(_userId: string): Promise<OnboardingState> {
    throw onboardingUnavailableFailure();
  }

  async saveStep(_userId: string, _input: SaveOnboardingStepInput): Promise<OnboardingState> {
    throw onboardingUnavailableFailure();
  }

  async complete(_userId: string): Promise<OnboardingState> {
    throw onboardingUnavailableFailure();
  }
}
