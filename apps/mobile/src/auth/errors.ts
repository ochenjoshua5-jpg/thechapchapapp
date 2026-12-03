import { AuthFailure, type AuthErrorCode } from '@/src/auth/types';

type ErrorContext = 'sign-in' | 'sign-up' | 'profile' | 'restore' | 'sign-out' | 'reset';

type UnknownAuthError = {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
};

const safeMessages: Record<AuthErrorCode, string> = {
  INVALID_CREDENTIALS: "That email and password don't match. Check them and try again.",
  OFFLINE: "Can't reach sign-in right now. Check your connection and retry.",
  SIGNUP_GATED: 'New account creation is not available yet.',
  CONFIRMATION_REQUIRED: 'If confirmation is required, check your email, then sign in.',
  BACKEND_UNAVAILABLE: 'Sign-in is not available right now. Please try again later.',
  PROFILE_UNAVAILABLE: "We couldn't load your private profile. Please retry.",
  RATE_LIMITED: 'Too many attempts. Try again in an hour.',
  EMAIL_NOT_CONFIRMED: 'Confirm your email first. Check your inbox for the link, then sign in.',
  UNKNOWN: 'Something went wrong. Try again in a moment.',
};

export function safeAuthFailure(code: AuthErrorCode, retryable = false): AuthFailure {
  return new AuthFailure(code, safeMessages[code], retryable);
}

/** Converts provider/network errors to a small allow-list; never returns provider text. */
export function mapAuthError(error: unknown, context: ErrorContext): AuthFailure {
  if (error instanceof AuthFailure) {
    return error;
  }

  const candidate = (error && typeof error === 'object' ? error : {}) as UnknownAuthError;
  const code = typeof candidate.code === 'string' ? candidate.code.toLowerCase() : '';
  const status = typeof candidate.status === 'number' ? candidate.status : undefined;
  const name = typeof candidate.name === 'string' ? candidate.name.toLowerCase() : '';
  const message = typeof candidate.message === 'string' ? candidate.message.toLowerCase() : '';

  if (context === 'profile') {
    return safeAuthFailure(message.includes('fetch') || message.includes('network') ? 'OFFLINE' : 'PROFILE_UNAVAILABLE', true);
  }

  if (context === 'restore' || context === 'sign-out') {
    return safeAuthFailure(message.includes('fetch') || message.includes('network') ? 'OFFLINE' : 'UNKNOWN', true);
  }

  if (status === 429 || code.includes('rate_limit') || message.includes('rate limit') || message.includes('too many')) {
    return safeAuthFailure('RATE_LIMITED');
  }

  if (context === 'sign-in' && (code === 'email_not_confirmed' || message.includes('email not confirmed'))) {
    return safeAuthFailure('EMAIL_NOT_CONFIRMED');
  }

  if (code === 'invalid_credentials'
    || code === 'invalid_grant'
    || message.includes('invalid login credentials')
    || message.includes('user not found')
    || status === 400 && context === 'sign-in') {
    return safeAuthFailure('INVALID_CREDENTIALS');
  }

  if (name.includes('retryablefetch')
    || name === 'typeerror'
    || message.includes('network request failed')
    || message.includes('failed to fetch')
    || message.includes('networkerror')
    || message.includes('timed out')
    || message.includes('timeout')) {
    return safeAuthFailure('OFFLINE', true);
  }

  if (context === 'sign-up'
    && (code.includes('email_not_confirmed') || message.includes('confirmation'))
    && !message.includes('email')) {
    return safeAuthFailure('CONFIRMATION_REQUIRED');
  }

  if (context === 'sign-up' && (code.includes('already') || message.includes('already registered'))) {
    return new AuthFailure('UNKNOWN', 'Could not create an account. If you already have one, try signing in.');
  }

  return safeAuthFailure('UNKNOWN', context === 'sign-up');
}

export function getSafeErrorMessage(error: unknown): string {
  return error instanceof AuthFailure ? error.message : safeMessages.UNKNOWN;
}
