export type ProfileErrorCode = 'NOT_AUTHENTICATED' | 'INVALID_DATA' | 'UNAVAILABLE' | 'DELETE_UNAVAILABLE';

export class ProfileFailure extends Error {
  readonly code: ProfileErrorCode;
  readonly retryable: boolean;

  constructor(code: ProfileErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'ProfileFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function profileUnavailableFailure(): ProfileFailure {
  return new ProfileFailure(
    'UNAVAILABLE',
    'Your private profile could not be reached. Check your connection and try again.',
    true,
  );
}

export function profileDeleteUnavailableFailure(): ProfileFailure {
  return new ProfileFailure(
    'DELETE_UNAVAILABLE',
    'We could not confirm whether account deletion finished. Try signing in again or contact support before retrying.',
    true,
  );
}
