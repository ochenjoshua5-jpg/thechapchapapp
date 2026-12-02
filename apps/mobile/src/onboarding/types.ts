import type { CampusSlug, InterestSlug } from '@/src/backend/types';

export const ONBOARDING_CONSENT_VERSION = 'chapchap-onboarding-notice-v1' as const;

export const ONBOARDING_STEPS = [
  'campus',
  'age-consent',
  'profile',
  'interests',
  'privacy',
  'welcome',
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
export type ConsentState = 'pending' | 'accepted';
export type PronounChoice = 'he-him' | 'she-her' | 'they-them';
export type ProfileVisibility = 'restricted' | 'campus';
/** The prototype has no authorized verification workflow; this value cannot be changed by a client. */
export type VerificationStatus = 'pending';

/** Private, owner-scoped onboarding response. It intentionally contains no email, age, or account role. */
export type OnboardingState = {
  step: OnboardingStep;
  isComplete: boolean;
  campusSlug: CampusSlug | null;
  consentState: ConsentState;
  consentVersion: string | null;
  displayName: string | null;
  pronouns: PronounChoice | null;
  bio: string | null;
  interestSlugs: InterestSlug[];
  profileVisibility: ProfileVisibility;
  verificationStatus: VerificationStatus;
};

/** These are the only profile and consent fields accepted by the onboarding repository. */
export type OnboardingFields = Partial<{
  campusSlug: CampusSlug | null;
  consentState: 'accepted';
  consentVersion: typeof ONBOARDING_CONSENT_VERSION;
  displayName: string;
  pronouns: PronounChoice | null;
  bio: string | null;
  interestSlugs: InterestSlug[];
  profileVisibility: ProfileVisibility;
}>;

export type SaveOnboardingStepInput = {
  nextStep: OnboardingStep;
  fields: OnboardingFields;
};

export type OnboardingRepositoryMode = 'demo' | 'local-supabase' | 'unavailable';

export type OnboardingRepository = {
  readonly mode: OnboardingRepositoryMode;
  readonly configurationNotice: string | null;
  getState(userId: string): Promise<OnboardingState>;
  saveStep(userId: string, input: SaveOnboardingStepInput): Promise<OnboardingState>;
  complete(userId: string): Promise<OnboardingState>;
};
