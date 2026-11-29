export type OnboardingErrorCode = 'INVALID_DATA' | 'NOT_READY' | 'UNAVAILABLE';

export class OnboardingFailure extends Error {
  readonly code: OnboardingErrorCode;
  readonly retryable: boolean;

  constructor(code: OnboardingErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'OnboardingFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function onboardingUnavailableFailure(): OnboardingFailure {
  return new OnboardingFailure(
    'UNAVAILABLE',
    'Your onboarding progress could not be reached. Check your connection and try again.',
    true,
  );
}
