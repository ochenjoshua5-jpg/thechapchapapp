export type AuthMode = 'demo' | 'supabase' | 'local-supabase' | 'unavailable';

/** The only identity data exposed to route guards and app UI. */
export type AuthSession = {
  userId: string;
  isDemo: boolean;
};

/** Minimal private row. It is never rendered as a public profile. */
export type OwnProfile = {
  userId: string;
};

export type SignUpResult =
  | { status: 'authenticated'; session: AuthSession }
  | { status: 'confirmation-required' };

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'OFFLINE'
  | 'SIGNUP_GATED'
  | 'CONFIRMATION_REQUIRED'
  | 'EMAIL_NOT_CONFIRMED'
  | 'RATE_LIMITED'
  | 'BACKEND_UNAVAILABLE'
  | 'PROFILE_UNAVAILABLE'
  | 'UNKNOWN';

export class AuthFailure extends Error {
  readonly code: AuthErrorCode;
  readonly retryable: boolean;

  constructor(code: AuthErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'AuthFailure';
    this.code = code;
    this.retryable = retryable;
  }
}

export type AuthRepository = {
  readonly mode: AuthMode;
  readonly demoLoginAvailable: boolean;
  readonly canSignUp: boolean;
  readonly configurationNotice: string | null;
  getSession(): Promise<AuthSession | null>;
  subscribe(listener: (session: AuthSession | null) => void): () => void;
  signInWithEmail(input: { email: string; password: string }): Promise<AuthSession>;
  signUpWithEmail(input: { email: string; password: string }): Promise<SignUpResult>;
  requestPasswordReset?(email: string): Promise<void>;
  resendConfirmation?(email: string): Promise<void>;
  signInWithDemo(): Promise<AuthSession>;
  signOut(): Promise<void>;
  getMyProfile(): Promise<OwnProfile>;
  handleAppState(state: string): void;
};
