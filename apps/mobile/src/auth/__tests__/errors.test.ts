import { mapAuthError } from '@/src/auth/errors';

describe('safe auth error mapping', () => {
  it('turns bad credentials into helpful, non-sensitive copy', () => {
    const error = mapAuthError(
      { code: 'invalid_credentials', message: 'Invalid login credentials: secret-detail@example.test' },
      'sign-in',
    );

    expect(error.code).toBe('INVALID_CREDENTIALS');
    expect(error.message).toBe("That email and password don't match. Check them and try again.");
    expect(error.message).not.toContain('secret-detail');
  });

  it('maps fetch failures to a retryable offline state without leaking provider text', () => {
    const error = mapAuthError(new TypeError('Failed to fetch http://local-key-service/private'), 'sign-in');

    expect(error.code).toBe('OFFLINE');
    expect(error.retryable).toBe(true);
    expect(error.message).toBe("Can't reach local sign-in right now. Check your connection and retry.");
    expect(error.message).not.toContain('local-key-service');
  });

  it('does not expose raw backend errors from private profile reads', () => {
    const error = mapAuthError({ message: 'SQLSTATE 42501 secret table policy' }, 'profile');

    expect(error.code).toBe('PROFILE_UNAVAILABLE');
    expect(error.message).toBe("We couldn't load your private profile. Please retry.");
    expect(error.message).not.toContain('42501');
  });
});
