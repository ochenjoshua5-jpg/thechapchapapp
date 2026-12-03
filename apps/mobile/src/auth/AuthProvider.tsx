import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { getSafeErrorMessage, mapAuthError } from '@/src/auth/errors';
import { authRepository } from '@/src/auth/runtime';
import type { AuthRepository, AuthSession, OwnProfile, SignUpResult } from '@/src/auth/types';

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out';

export type AuthContextValue = {
  status: AuthStatus;
  session: AuthSession | null;
  mode: AuthRepository['mode'];
  demoLoginAvailable: boolean;
  canSignUp: boolean;
  configurationNotice: string | null;
  restoreError: string | null;
  signInWithEmail(input: { email: string; password: string }): Promise<AuthSession>;
  signUpWithEmail(input: { email: string; password: string }): Promise<SignUpResult>;
  requestPasswordReset(email: string): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
  signInWithDemo(): Promise<AuthSession>;
  signOut(): Promise<void>;
  getMyProfile(): Promise<OwnProfile>;
  retryRestore(): Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
  repository?: AuthRepository;
};

export function AuthProvider({ children, repository = authRepository }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const applySession = useCallback((nextSession: AuthSession | null) => {
    setSession(nextSession);
    setStatus(nextSession ? 'signed-in' : 'signed-out');
    setRestoreError(null);
  }, []);

  const restore = useCallback(async () => {
    setStatus('loading');
    try {
      applySession(await repository.getSession());
    } catch (error) {
      setSession(null);
      setStatus('signed-out');
      setRestoreError(getSafeErrorMessage(mapAuthError(error, 'restore')));
    }
  }, [applySession, repository]);

  useEffect(() => {
    let receivedSessionEvent = false;
    const unsubscribe = repository.subscribe((nextSession) => {
      receivedSessionEvent = true;
      applySession(nextSession);
    });

    void repository.getSession()
      .then((restoredSession) => {
        if (!receivedSessionEvent) {
          applySession(restoredSession);
        }
      })
      .catch((error: unknown) => {
        if (!receivedSessionEvent) {
          setSession(null);
          setStatus('signed-out');
          setRestoreError(getSafeErrorMessage(mapAuthError(error, 'restore')));
        }
      });

    if (Platform.OS !== 'web') {
      repository.handleAppState(AppState.currentState ?? 'unknown');
      const appStateSubscription = AppState.addEventListener('change', (state) => {
        repository.handleAppState(state);
      });
      return () => {
        unsubscribe();
        appStateSubscription.remove();
      };
    }

    return unsubscribe;
  }, [applySession, repository]);

  const signInWithEmail = useCallback(async (input: { email: string; password: string }) => {
    try {
      const nextSession = await repository.signInWithEmail(input);
      applySession(nextSession);
      return nextSession;
    } catch (error) {
      throw mapAuthError(error, 'sign-in');
    }
  }, [applySession, repository]);

  const signUpWithEmail = useCallback(async (input: { email: string; password: string }) => {
    try {
      const result = await repository.signUpWithEmail(input);
      if (result.status === 'authenticated') {
        applySession(result.session);
      }
      return result;
    } catch (error) {
      throw mapAuthError(error, 'sign-up');
    }
  }, [applySession, repository]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!repository.requestPasswordReset) throw mapAuthError(null, 'reset');
    try {
      await repository.requestPasswordReset(email);
    } catch (error) {
      throw mapAuthError(error, 'reset');
    }
  }, [repository]);

  const resendConfirmation = useCallback(async (email: string) => {
    if (!repository.resendConfirmation) throw mapAuthError(null, 'resend');
    try {
      await repository.resendConfirmation(email);
    } catch (error) {
      throw mapAuthError(error, 'resend');
    }
  }, [repository]);

  const signInWithDemo = useCallback(async () => {
    try {
      const nextSession = await repository.signInWithDemo();
      applySession(nextSession);
      return nextSession;
    } catch (error) {
      throw mapAuthError(error, 'sign-in');
    }
  }, [applySession, repository]);

  const signOut = useCallback(async () => {
    try {
      await repository.signOut();
      applySession(null);
    } catch (error) {
      throw mapAuthError(error, 'sign-out');
    }
  }, [applySession, repository]);

  const getMyProfile = useCallback(() => repository.getMyProfile(), [repository]);

  const contextValue = useMemo<AuthContextValue>(() => ({
    status,
    session,
    mode: repository.mode,
    demoLoginAvailable: repository.demoLoginAvailable,
    canSignUp: repository.canSignUp,
    configurationNotice: repository.configurationNotice,
    restoreError,
    signInWithEmail,
    signUpWithEmail,
    requestPasswordReset,
    resendConfirmation,
    signInWithDemo,
    signOut,
    getMyProfile,
    retryRestore: restore,
  }), [
    status,
    session,
    repository,
    restoreError,
    signInWithEmail,
    signUpWithEmail,
    requestPasswordReset,
    resendConfirmation,
    signInWithDemo,
    signOut,
    getMyProfile,
    restore,
  ]);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function resolveProtectedRoute(status: AuthStatus): 'loading' | 'allow' | 'redirect-to-welcome' {
  if (status === 'loading') {
    return 'loading';
  }
  return status === 'signed-in' ? 'allow' : 'redirect-to-welcome';
}

export function resolveAuthRoute(status: AuthStatus): 'loading' | 'allow' | 'redirect-to-home' {
  if (status === 'loading') {
    return 'loading';
  }
  return status === 'signed-in' ? 'redirect-to-home' : 'allow';
}
