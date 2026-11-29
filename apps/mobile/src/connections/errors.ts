export type ConnectionErrorCode =
  | 'BACKEND_UNAVAILABLE'
  | 'CONFLICT'
  | 'FEATURE_DISABLED'
  | 'FORBIDDEN'
  | 'INVALID_DATA'
  | 'INVALID_INPUT'
  | 'NOT_AUTHENTICATED'
  | 'NOT_FOUND';

export class ConnectionFailure extends Error {
  readonly code: ConnectionErrorCode;
  readonly retryable: boolean;

  constructor(code: ConnectionErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'ConnectionFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function connectionsUnavailableFailure(): ConnectionFailure {
  return new ConnectionFailure(
    'BACKEND_UNAVAILABLE',
    'Community connections could not be reached. Check your connection and try again.',
    true,
  );
}
