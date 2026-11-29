import { resolveAuthRoute, resolveProtectedRoute } from '@/src/auth/AuthProvider';

describe('session-aware route access', () => {
  it('keeps protected tabs loading while a saved session is restored', () => {
    expect(resolveProtectedRoute('loading')).toBe('loading');
  });

  it('redirects signed-out protected-tab access to the welcome flow', () => {
    expect(resolveProtectedRoute('signed-out')).toBe('redirect-to-welcome');
  });

  it('allows protected routes only after a session is established', () => {
    expect(resolveProtectedRoute('signed-in')).toBe('allow');
  });

  it('redirects signed-in users out of the public auth routes', () => {
    expect(resolveAuthRoute('signed-in')).toBe('redirect-to-tabs');
    expect(resolveAuthRoute('signed-out')).toBe('allow');
  });
});
