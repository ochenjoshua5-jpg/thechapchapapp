import { AuthFailure, type AuthRepository, type AuthSession, type OwnProfile, type SignUpResult } from '@/src/auth/types';
import type { KeyValueStorage } from '@/src/auth/storage';
import { safeAuthFailure } from '@/src/auth/errors';

const DEMO_SESSION_KEY = 'chapchap.demo-session.v1';
const DEMO_USER_ID = '00000000-0000-4000-8000-000000000004';

const DEMO_SESSION: AuthSession = { userId: DEMO_USER_ID, isDemo: true };

/** Local-only fixture. It has no password, OTP, email delivery or server authority. */
export class DemoAuthRepository implements AuthRepository {
  readonly mode = 'demo' as const;
  readonly canSignUp = false;
  readonly demoLoginAvailable: boolean;
  readonly configurationNotice: string | null;
  private readonly enabled: boolean;
  private readonly listeners = new Set<(session: AuthSession | null) => void>();

  constructor(
    private readonly storage: KeyValueStorage,
    enabled: boolean,
    configurationNotice: string | null = null,
    private readonly clearAppData: (() => Promise<void>) | null = null,
  ) {
    // The runtime passes only the resolved, fail-closed configuration here.
    this.enabled = enabled;
    this.demoLoginAvailable = this.enabled;
    this.configurationNotice = configurationNotice;
  }

  async getSession(): Promise<AuthSession | null> {
    if (!this.enabled) {
      return null;
    }
    const stored = await this.storage.getItem(DEMO_SESSION_KEY);
    if (stored !== DEMO_USER_ID) {
      return null;
    }
    return { ...DEMO_SESSION };
  }

  subscribe(listener: (session: AuthSession | null) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async signInWithEmail(): Promise<AuthSession> {
    throw safeAuthFailure('BACKEND_UNAVAILABLE');
  }

  async signUpWithEmail(): Promise<SignUpResult> {
    throw safeAuthFailure('SIGNUP_GATED');
  }

  async signInWithDemo(): Promise<AuthSession> {
    if (!this.enabled) {
      throw safeAuthFailure('BACKEND_UNAVAILABLE');
    }
    await this.storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    this.emit(DEMO_SESSION);
    return { ...DEMO_SESSION };
  }

  async signOut(): Promise<void> {
    if (this.clearAppData && await this.storage.getItem(DEMO_SESSION_KEY) === DEMO_USER_ID) {
      await this.clearAppData();
    }
    await this.storage.removeItem(DEMO_SESSION_KEY);
    this.emit(null);
  }

  async getMyProfile(): Promise<OwnProfile> {
    const currentSession = await this.getSession();
    if (!currentSession) {
      throw new AuthFailure('PROFILE_UNAVAILABLE', "We couldn't load your private profile. Please sign in again.");
    }
    return { userId: currentSession.userId };
  }

  handleAppState(): void {
    // The local fixture has no refresh token or background network activity.
  }

  private emit(session: AuthSession | null): void {
    this.listeners.forEach((listener) => listener(session ? { ...session } : null));
  }
}

export { DEMO_SESSION_KEY, DEMO_USER_ID };
