import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { mapAuthError, safeAuthFailure } from '@/src/auth/errors';
import type { KeyValueStorage } from '@/src/auth/storage';
import { AuthFailure, type AuthRepository, type AuthSession, type OwnProfile, type SignUpResult } from '@/src/auth/types';

function toAppSession(session: Session | null): AuthSession | null {
  return session ? { userId: session.user.id, isDemo: false } : null;
}

export function createLocalSupabaseClient(url: string, clientKey: string, storage: KeyValueStorage): SupabaseClient {
  return createClient(url, clientKey, {
    auth: {
      autoRefreshToken: true,
      // Web only: confirmation and reset links from email arrive with a PKCE code in the URL.
      detectSessionInUrl: Platform.OS === 'web',
      flowType: 'pkce',
      persistSession: true,
      storage,
    },
    global: {
      headers: { 'X-Client-Info': 'chapchap-mobile-local-auth' },
    },
  });
}

export class LocalSupabaseAuthRepository implements AuthRepository {
  readonly mode: 'local-supabase' | 'supabase';
  readonly demoLoginAvailable = false;
  readonly canSignUp: boolean;
  readonly configurationNotice: string | null;
  private readonly listeners = new Set<(session: AuthSession | null) => void>();
  private authSubscription: { unsubscribe(): void } | null = null;

  constructor(
    private readonly client: SupabaseClient,
    canSignUp: boolean,
    configurationNotice: string | null = null,
    private readonly clearAppData: (() => Promise<void>) | null = null,
    mode: 'local-supabase' | 'supabase' = 'local-supabase',
  ) {
    this.mode = mode;
    this.canSignUp = canSignUp;
    this.configurationNotice = configurationNotice;
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      const appSession = toAppSession(session);
      this.listeners.forEach((listener) => listener(appSession));
    });
    this.authSubscription = data.subscription;
  }

  async getSession(): Promise<AuthSession | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) {
      throw mapAuthError(error, 'restore');
    }
    return toAppSession(data.session);
  }

  subscribe(listener: (session: AuthSession | null) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async signInWithEmail(input: { email: string; password: string }): Promise<AuthSession> {
    try {
      const { data, error } = await this.client.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw error;
      }
      const session = toAppSession(data.session);
      if (!session) {
        throw safeAuthFailure('INVALID_CREDENTIALS');
      }
      return session;
    } catch (error) {
      throw mapAuthError(error, 'sign-in');
    }
  }

  async signUpWithEmail(input: { email: string; password: string }): Promise<SignUpResult> {
    if (!this.canSignUp) {
      throw safeAuthFailure('SIGNUP_GATED');
    }

    try {
      const { data, error } = await this.client.auth.signUp({
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw error;
      }
      const session = toAppSession(data.session);
      return session
        ? { status: 'authenticated', session }
        : { status: 'confirmation-required' };
    } catch (error) {
      throw mapAuthError(error, 'sign-up');
    }
  }

  async requestPasswordReset(email: string): Promise<void> {
    const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}/auth/new-password`
      : undefined;
    try {
      const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
    } catch (error) {
      throw mapAuthError(error, 'reset');
    }
  }

  async updatePassword(password: string): Promise<void> {
    try {
      const { error } = await this.client.auth.updateUser({ password });
      if (error) {
        throw new AuthFailure('UNKNOWN', "We couldn't update your password. Request a new reset link and try again.");
      }
    } catch (error) {
      throw mapAuthError(error, 'reset');
    }
  }

  async signInWithDemo(): Promise<AuthSession> {
    throw safeAuthFailure('BACKEND_UNAVAILABLE');
  }

  async signOut(): Promise<void> {
    try {
      if (this.clearAppData) await this.clearAppData();
      const { error } = await this.client.auth.signOut({ scope: 'local' });
      if (error) {
        throw error;
      }
    } catch (error) {
      throw mapAuthError(error, 'sign-out');
    }
  }

  async getMyProfile(): Promise<OwnProfile> {
    try {
      // Do not accept a user id from the UI; RLS and auth.uid() determine this row.
      const { data, error } = await this.client.from('profiles').select('user_id').single();
      if (error || !data) {
        throw error ?? new Error('profile unavailable');
      }
      return { userId: data.user_id as string };
    } catch (error) {
      throw mapAuthError(error, 'profile');
    }
  }

  handleAppState(state: string): void {
    if (state === 'active') {
      this.client.auth.startAutoRefresh();
    } else {
      this.client.auth.stopAutoRefresh();
    }
  }

  dispose(): void {
    this.authSubscription?.unsubscribe();
    this.authSubscription = null;
    this.listeners.clear();
    this.client.auth.stopAutoRefresh();
  }
}
