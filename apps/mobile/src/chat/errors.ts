export type ChatErrorCode =
  | 'DISABLED'
  | 'NOT_AUTHENTICATED'
  | 'INVALID_INPUT'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INVALID_DATA'
  | 'UNAVAILABLE';

export class ChatFailure extends Error {
  readonly code: ChatErrorCode;
  readonly retryable: boolean;

  constructor(code: ChatErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'ChatFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function disabledChatFailure(): ChatFailure {
  return new ChatFailure('DISABLED', 'Messaging is not available for this account yet.');
}

export function unavailableChatFailure(): ChatFailure {
  return new ChatFailure('UNAVAILABLE', 'Your message could not be sent. Please try again.', true);
}
