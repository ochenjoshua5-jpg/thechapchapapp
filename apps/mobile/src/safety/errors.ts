export type SafetyErrorCode =
  | 'BACKEND_UNAVAILABLE'
  | 'FORBIDDEN'
  | 'INVALID_DATA'
  | 'INVALID_INPUT'
  | 'NOT_AUTHENTICATED'
  | 'NOT_FOUND'
  | 'RATE_LIMITED';

export class SafetyFailure extends Error {
  readonly code: SafetyErrorCode;
  readonly retryable: boolean;

  constructor(code: SafetyErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'SafetyFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function safetyUnavailableFailure(): SafetyFailure {
  return new SafetyFailure(
    'BACKEND_UNAVAILABLE',
    'Safety tools are unavailable right now. Try again shortly.',
    true,
  );
}

export function invalidSafetyInputFailure(): SafetyFailure {
  return new SafetyFailure('INVALID_INPUT', 'Check the selected item and report details, then try again.');
}
