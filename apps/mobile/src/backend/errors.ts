export type BackendErrorCode =
  | 'BACKEND_UNAVAILABLE'
  | 'INVALID_DATA'
  | 'INVALID_SELECTION'
  | 'INVALID_CURSOR'
  | 'NOT_AUTHENTICATED'
  | 'FORBIDDEN';

export class BackendFailure extends Error {
  readonly code: BackendErrorCode;
  readonly retryable: boolean;

  constructor(code: BackendErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'BackendFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function backendUnavailableFailure(): BackendFailure {
  return new BackendFailure(
    'BACKEND_UNAVAILABLE',
    'The local catalogue is unavailable. Retry, or select EXPO_PUBLIC_BACKEND_MODE=demo for offline sample data.',
    true,
  );
}

export function invalidSelectionFailure(): BackendFailure {
  return new BackendFailure(
    'INVALID_SELECTION',
    'Choose a campus or interest from the available options.',
  );
}

export function invalidCursorFailure(): BackendFailure {
  return new BackendFailure(
    'INVALID_CURSOR',
    'This discovery page has expired or does not match the selected filters. Refresh the list and try again.',
  );
}

export function discoveryAuthorizationFailure(code: 'NOT_AUTHENTICATED' | 'FORBIDDEN'): BackendFailure {
  return code === 'NOT_AUTHENTICATED'
    ? new BackendFailure('NOT_AUTHENTICATED', 'Sign in to discover campus groups.')
    : new BackendFailure('FORBIDDEN', 'Discovery is not available for this account.');
}
