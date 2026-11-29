export type UgcErrorCode =
  | 'BACKEND_UNAVAILABLE'
  | 'CONFLICT'
  | 'FORBIDDEN'
  | 'INVALID_CURSOR'
  | 'INVALID_DATA'
  | 'INVALID_INPUT'
  | 'NOT_AUTHENTICATED'
  | 'NOT_FOUND';

export class UgcFailure extends Error {
  readonly code: UgcErrorCode;
  readonly retryable: boolean;

  constructor(code: UgcErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'UgcFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function ugcUnavailableFailure(): UgcFailure {
  return new UgcFailure(
    'BACKEND_UNAVAILABLE',
    'Campus posts are unavailable right now. Try again shortly.',
    true,
  );
}

export function invalidUgcInputFailure(): UgcFailure {
  return new UgcFailure('INVALID_INPUT', 'Check the post or poll text and try again.');
}

export function invalidUgcCursorFailure(): UgcFailure {
  return new UgcFailure('INVALID_CURSOR', 'This feed page is no longer available. Refresh the feed and try again.');
}
