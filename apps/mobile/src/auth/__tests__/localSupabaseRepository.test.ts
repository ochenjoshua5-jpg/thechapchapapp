import type { Session, SupabaseClient } from '@supabase/supabase-js';

import { LocalSupabaseAuthRepository } from '@/src/auth/localSupabaseRepository';

const LOCAL_USER_ID = '00000000-0000-4000-8000-000000000021';
const localSession = { user: { id: LOCAL_USER_ID } } as Session;

function makeClient() {
  const profileQuery = {
    single: jest.fn().mockResolvedValue({ data: { user_id: LOCAL_USER_ID }, error: null }),
  };
  const select = jest.fn().mockReturnValue(profileQuery);
  const subscription = { unsubscribe: jest.fn() };
  const auth = {
    onAuthStateChange: jest.fn(() => ({ data: { subscription } })),
    getSession: jest.fn().mockResolvedValue({ data: { session: localSession }, error: null }),
    signInWithPassword: jest.fn().mockResolvedValue({ data: { session: localSession }, error: null }),
    signUp: jest.fn().mockResolvedValue({ data: { session: localSession }, error: null }),
    resetPasswordForEmail: jest.fn().mockResolvedValue({ error: null }),
    signOut: jest.fn().mockResolvedValue({ error: null }),
    startAutoRefresh: jest.fn(),
    stopAutoRefresh: jest.fn(),
  };
  const from = jest.fn().mockReturnValue({ select });
  const client = { auth, from } as unknown as SupabaseClient;

  return { client, auth, from, select, profileQuery, subscription };
}

describe('local Supabase auth adapter', () => {
  it('signs in with email/password and exposes only the session user id', async () => {
    const { client, auth } = makeClient();
    const repository = new LocalSupabaseAuthRepository(client, false);

    await expect(repository.signInWithEmail({ email: 'test@example.test', password: 'local-test-password' }))
      .resolves.toEqual({ userId: LOCAL_USER_ID, isDemo: false });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'test@example.test',
      password: 'local-test-password',
    });
  });

  it('requests a recovery email through Supabase', async () => {
    const { client, auth } = makeClient();
    const repository = new LocalSupabaseAuthRepository(client, false);
    await repository.requestPasswordReset('user@example.test');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('user@example.test', expect.anything());
  });

  it('uses local-scope sign-out so leaving a session does not require network access', async () => {
    const { client, auth } = makeClient();
    const repository = new LocalSupabaseAuthRepository(client, false);

    await repository.signOut();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('reads the RLS-scoped profile without accepting a user id from the screen', async () => {
    const { client, from, select, profileQuery } = makeClient();
    const repository = new LocalSupabaseAuthRepository(client, false);

    await expect(repository.getMyProfile()).resolves.toEqual({ userId: LOCAL_USER_ID });
    expect(from).toHaveBeenCalledWith('profiles');
    expect(select).toHaveBeenCalledWith('user_id');
    expect(profileQuery.single).toHaveBeenCalledTimes(1);
  });

  it('gates signup unless explicitly enabled for the local development build', async () => {
    const { client, auth } = makeClient();
    const repository = new LocalSupabaseAuthRepository(client, false);

    await expect(repository.signUpWithEmail({ email: 'test@example.test', password: 'local-test-password' }))
      .rejects.toMatchObject({ code: 'SIGNUP_GATED' });
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('returns a session when local confirmation is disabled and otherwise surfaces a confirmation state', async () => {
    const authenticatedClient = makeClient();
    const authenticatedRepository = new LocalSupabaseAuthRepository(authenticatedClient.client, true);
    await expect(authenticatedRepository.signUpWithEmail({ email: 'new@example.test', password: 'local-test-password' }))
      .resolves.toEqual({ status: 'authenticated', session: { userId: LOCAL_USER_ID, isDemo: false } });

    const confirmationClient = makeClient();
    confirmationClient.auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    const confirmationRepository = new LocalSupabaseAuthRepository(confirmationClient.client, true);
    await expect(confirmationRepository.signUpWithEmail({ email: 'new@example.test', password: 'local-test-password' }))
      .resolves.toEqual({ status: 'confirmation-required' });
  });

  it('pauses and resumes token refresh with native app lifecycle', () => {
    const { client, auth } = makeClient();
    const repository = new LocalSupabaseAuthRepository(client, false);

    repository.handleAppState('background');
    repository.handleAppState('active');

    expect(auth.stopAutoRefresh).toHaveBeenCalledTimes(1);
    expect(auth.startAutoRefresh).toHaveBeenCalledTimes(1);
  });
});
