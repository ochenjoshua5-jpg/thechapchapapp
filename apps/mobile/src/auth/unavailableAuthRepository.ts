import { AuthFailure, type AuthRepository, type AuthSession, type OwnProfile, type SignUpResult } from '@/src/auth/types';
import { safeAuthFailure } from '@/src/auth/errors';

export class UnavailableAuthRepository implements AuthRepository {
  readonly mode = 'unavailable' as const;
  readonly demoLoginAvailable = false;
  readonly canSignUp = false;
  readonly configurationNotice: string;

  constructor(configurationNotice: string) {
    this.configurationNotice = configurationNotice;
  }

  async getSession(): Promise<AuthSession | null> {
    return null;
  }

  subscribe(): () => void {
    return () => undefined;
  }

  async signInWithEmail(): Promise<AuthSession> {
    throw safeAuthFailure('BACKEND_UNAVAILABLE');
  }

  async signUpWithEmail(): Promise<SignUpResult> {
    throw safeAuthFailure('SIGNUP_GATED');
  }

  async signInWithDemo(): Promise<AuthSession> {
    throw safeAuthFailure('BACKEND_UNAVAILABLE');
  }

  async signOut(): Promise<void> {
    // No local session exists in this mode.
  }

  async getMyProfile(): Promise<OwnProfile> {
    throw new AuthFailure('PROFILE_UNAVAILABLE', "We couldn't load your private profile. Please sign in again.");
  }

  handleAppState(): void {
    // No backend is configured.
  }
}
