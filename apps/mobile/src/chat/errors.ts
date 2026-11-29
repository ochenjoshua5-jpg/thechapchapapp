export type ChatErrorCode =
  | 'DISABLED'
  | 'NOT_AUTHENTICATED'
  | 'INVALID_INPUT'
  | 'FORBIDDEN'
  | 'CONFLICT'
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
  return new ChatFailure('DISABLED', 'Chat is turned off for real accounts in this build.');
}

export function unavailableChatFailure(): ChatFailure {
  return new ChatFailure('UNAVAILABLE', 'The local demo could not save this message. Retry it safely.', true);
}
