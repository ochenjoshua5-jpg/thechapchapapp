export type NotificationErrorCode = 'DISABLED' | 'NOT_AUTHENTICATED' | 'INVALID_INPUT' | 'INVALID_DATA' | 'UNAVAILABLE';

export class NotificationFailure extends Error {
  readonly code: NotificationErrorCode;
  readonly retryable: boolean;

  constructor(code: NotificationErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'NotificationFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export function disabledNotificationsFailure(): NotificationFailure {
  return new NotificationFailure('DISABLED', 'In-app demo notices are not configured for real accounts in this build.');
}

export function unavailableNotificationsFailure(): NotificationFailure {
  return new NotificationFailure('UNAVAILABLE', 'Your local notification view could not be saved. Try again.', true);
}
