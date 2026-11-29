export type BackendErrorCode = 'BACKEND_UNAVAILABLE' | 'INVALID_DATA' | 'INVALID_SELECTION';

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
