import {
  isDevelopmentFixtureEnabled,
  isLocalSupabaseUrl,
  resolveAuthConfiguration,
  type AuthEnvironment,
} from '@/src/auth/config';

function makeAnonKey(role = 'anon') {
  const payload = globalThis.btoa(JSON.stringify({ role }));
  return `header.${payload}.signature`;
}

const baseEnvironment: AuthEnvironment = {
  isDevelopmentBuild: true,
  platform: 'android',
  demoAuth: 'true',
};

describe('auth runtime configuration', () => {
  it('keeps the fixture strictly development-only even when its env flag is true', () => {
    expect(isDevelopmentFixtureEnabled(true, 'true')).toBe(true);
    expect(isDevelopmentFixtureEnabled(true, 'false')).toBe(false);
    expect(isDevelopmentFixtureEnabled(false, 'true')).toBe(false);
  });

  it('allows local addresses on native and keeps browser builds on the offline fixture', () => {
    expect(isLocalSupabaseUrl('http://127.0.0.1:54321', 'android')).toBe(true);
    expect(isLocalSupabaseUrl('http://10.0.2.2:54321', 'android')).toBe(true);
    expect(isLocalSupabaseUrl('http://192.168.1.4:54321', 'ios')).toBe(true);
    expect(isLocalSupabaseUrl('http://127.0.0.1:54321', 'web')).toBe(false);
    expect(isLocalSupabaseUrl('http://192.168.1.4:54321', 'web')).toBe(false);
    expect(isLocalSupabaseUrl('https://project.supabase.co', 'android')).toBe(false);
    expect(isLocalSupabaseUrl('http://user:pass@192.168.1.4:54321', 'android')).toBe(false);
  });

  it('uses an explicit demo backend without requiring Supabase settings', () => {
    const configuration = resolveAuthConfiguration({
      isDevelopmentBuild: true,
      platform: 'android',
      backendMode: 'demo',
    });

    expect(configuration).toMatchObject({ mode: 'demo', demoLoginAvailable: true, canSignUp: false });
  });

  it('lets an explicit demo mode override otherwise valid local Supabase settings', () => {
    const configuration = resolveAuthConfiguration({
      ...baseEnvironment,
      backendMode: 'demo',
      supabaseUrl: 'http://10.0.2.2:54321',
      supabasePublishableKey: 'sb_publishable_local-test-key',
    });

    expect(configuration.mode).toBe('demo');
  });

  it('fails closed when requested local Supabase is not configured', () => {
    const configuration = resolveAuthConfiguration({
      ...baseEnvironment,
      backendMode: 'local-supabase',
    });

    expect(configuration.mode).toBe('unavailable');
    expect(configuration.demoLoginAvailable).toBe(false);
    expect(configuration.configurationNotice).toContain('No demo data was loaded');
  });

  it.each([undefined, 'unknown'])('never implicitly selects a demo for mode %s', (backendMode) => {
    expect(resolveAuthConfiguration({ ...baseEnvironment, backendMode }))
      .toMatchObject({ mode: 'unavailable', demoLoginAvailable: false });
  });

  it('does not activate demo mode in a release build even when explicitly requested', () => {
    const configuration = resolveAuthConfiguration({
      isDevelopmentBuild: false,
      platform: 'android',
      backendMode: 'demo',
      demoAuth: 'true',
    });

    expect(configuration.mode).toBe('unavailable');
    expect(configuration.demoLoginAvailable).toBe(false);
  });

  it.each([undefined, 'false', 'TRUE', ' true '])('fails closed in release when preview opt-in is %s', (flag) => {
    expect(resolveAuthConfiguration({
      isDevelopmentBuild: false, platform: 'android', backendMode: 'demo', allowPreviewDemo: flag,
    })).toMatchObject({ mode: 'unavailable', demoLoginAvailable: false });
  });

  it('permits a synthetic preview in release only for explicit demo mode', () => {
    const release: AuthEnvironment = {
      isDevelopmentBuild: false, platform: 'android', allowPreviewDemo: 'true',
    };
    expect(resolveAuthConfiguration({ ...release, backendMode: 'demo' }))
      .toMatchObject({ mode: 'demo', demoLoginAvailable: true, canSignUp: false });
    for (const backendMode of [undefined, 'local-supabase', 'unknown']) {
      expect(resolveAuthConfiguration({ ...release, backendMode }).mode).toBe('unavailable');
    }
  });

  it('accepts only a local URL plus a public anon/publishable key', () => {
    const configuration = resolveAuthConfiguration({
      ...baseEnvironment,
      supabaseUrl: 'http://10.0.2.2:54321',
      supabaseAnonKey: makeAnonKey(),
    });

    expect(configuration).toMatchObject({
      mode: 'local-supabase',
      canSignUp: false,
      demoLoginAvailable: false,
    });
    expect(configuration.configurationNotice).toContain('off by default');
  });

  it('requires a development opt-in before local account creation', () => {
    const configuration = resolveAuthConfiguration({
      ...baseEnvironment,
      supabaseUrl: 'http://10.0.2.2:54321',
      supabasePublishableKey: 'sb_publishable_local-test-key',
      localSignupEnabled: 'true',
    });

    expect(configuration).toMatchObject({ mode: 'local-supabase', canSignUp: true });
  });

  it('rejects service-role keys and hosted Supabase URLs without making a network connection', () => {
    const serviceRole = resolveAuthConfiguration({
      ...baseEnvironment,
      supabaseUrl: 'http://10.0.2.2:54321',
      supabaseAnonKey: makeAnonKey('service_role'),
    });
    const hosted = resolveAuthConfiguration({
      ...baseEnvironment,
      supabaseUrl: 'https://project.supabase.co',
      supabasePublishableKey: 'sb_publishable_public-key',
    });

    expect(serviceRole.mode).toBe('unavailable');
    expect(serviceRole.configurationNotice).toContain('service-role');
    expect(hosted.mode).toBe('unavailable');
    expect(hosted.configurationNotice).toContain('remote host');
  });

  it('does not enable the fixture or signup in a release build', () => {
    const configuration = resolveAuthConfiguration({
      isDevelopmentBuild: false,
      platform: 'android',
      demoAuth: 'true',
      supabaseUrl: 'http://10.0.2.2:54321',
      supabasePublishableKey: 'sb_publishable_local-test-key',
      localSignupEnabled: 'true',
    });

    expect(configuration.mode).toBe('local-supabase');
    expect(configuration.demoLoginAvailable).toBe(false);
    expect(configuration.canSignUp).toBe(false);
  });
});
