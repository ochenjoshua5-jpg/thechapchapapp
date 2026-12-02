import { Platform } from 'react-native';

export type RuntimePlatform = 'android' | 'ios' | 'web' | 'other';

export type AuthEnvironment = {
  isDevelopmentBuild: boolean;
  platform: RuntimePlatform;
  backendMode?: string;
  demoAuth?: string;
  allowPreviewDemo?: string;
  supabaseUrl?: string;
  supabasePublishableKey?: string;
  supabaseAnonKey?: string;
  localSignupEnabled?: string;
  signupEnabled?: string;
};

export type AuthConfiguration =
  | {
      mode: 'local-supabase' | 'supabase';
      url: string;
      clientKey: string;
      canSignUp: boolean;
      demoLoginAvailable: false;
      configurationNotice: string | null;
    }
  | {
      mode: 'demo';
      demoLoginAvailable: true;
      canSignUp: false;
      configurationNotice: string | null;
    }
  | {
      mode: 'unavailable';
      demoLoginAvailable: false;
      canSignUp: false;
      configurationNotice: string;
    };

const LOCAL_SIGNUP_NOTICE = 'New account creation is off by default. Enable it only for a verified local test setup.';

/** A fixture may only be used by a development bundle; the env flag cannot override this guard. */
export function isDevelopmentFixtureEnabled(
  isDevelopmentBuild: boolean,
  flag: string | undefined,
): boolean {
  return isDevelopmentBuild && flag?.toLowerCase() !== 'false';
}

export function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return host === 'localhost' || host.endsWith('.localhost') || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host);
}

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return false;
  }
  const [first, second] = parts.map(Number);
  if (parts.some((part) => Number(part) > 255)) {
    return false;
  }

  return first === 10
    || first === 192 && second === 168
    || first === 172 && second >= 16 && second <= 31;
}

function isPrivateIpv6(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return host.includes(':') && (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || /^fe[89ab][0-9a-f]:/.test(host));
}

export function isLocalSupabaseUrl(value: string, platform: RuntimePlatform): boolean {
  if (platform === 'web') {
    // This preview has no backend proxy. Keep browser code on the offline fixture rather than calling a local API directly.
    return false;
  }

  try {
    const parsed = new URL(value);
    const localHost = isLoopbackHost(parsed.hostname)
      || isPrivateIpv4(parsed.hostname)
      || isPrivateIpv6(parsed.hostname);

    return (parsed.protocol === 'http:' || parsed.protocol === 'https:')
      && !parsed.username
      && !parsed.password
      && !parsed.search
      && !parsed.hash
      && localHost;
  } catch {
    return false;
  }
}

export function isHostedSupabaseUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.supabase\.co$/.test(url.hostname)
      && !url.username && !url.password && !url.port && !url.search && !url.hash && (url.pathname === '/' || url.pathname === '');
  } catch {
    return false;
  }
}

function hasAnonymousClientRole(key: string): boolean {
  if (key.startsWith('sb_publishable_')) {
    return true;
  }
  if (key.startsWith('sb_secret_')) {
    return false;
  }

  const parts = key.split('.');
  if (parts.length !== 3) {
    return false;
  }

  try {
    const decoder = (globalThis as typeof globalThis & { atob?: (input: string) => string }).atob;
    if (!decoder) {
      return false;
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const claims = JSON.parse(decoder(paddedPayload)) as { role?: unknown };
    return claims.role === 'anon';
  } catch {
    return false;
  }
}

export function resolveAuthConfiguration(environment: AuthEnvironment): AuthConfiguration {
  const fixtureEnabled = isDevelopmentFixtureEnabled(environment.isDevelopmentBuild, environment.demoAuth);
  const requestedMode = environment.backendMode?.trim().toLowerCase();
  const url = environment.supabaseUrl?.trim() ?? '';
  const clientKey = environment.supabasePublishableKey?.trim()
    || environment.supabaseAnonKey?.trim()
    || '';
  const hasAnySupabaseSetting = Boolean(url || clientKey);
  const localSupabaseIsConfigured = Boolean(
    url && clientKey && isLocalSupabaseUrl(url, environment.platform) && hasAnonymousClientRole(clientKey),
  );
  const rejectedSupabaseNotice = hasAnySupabaseSetting
    ? 'Supabase settings were rejected. Only a local URL and a public anon/publishable key are accepted; no remote host or service-role key is used.'
    : null;

  if (requestedMode === 'demo') {
    if (fixtureEnabled || environment.allowPreviewDemo === 'true') {
      return {
        mode: 'demo',
        demoLoginAvailable: true,
        canSignUp: false,
        configurationNotice: null,
      };
    }
    return {
      mode: 'unavailable',
      demoLoginAvailable: false,
      canSignUp: false,
      configurationNotice: 'Demo mode was requested, but the fixture is disabled in this build.',
    };
  }

  if (requestedMode === 'supabase') {
    const localUrl = isLocalSupabaseUrl(url, environment.platform === 'web' ? 'other' : environment.platform);
    if (url && clientKey && (isHostedSupabaseUrl(url) || localUrl) && hasAnonymousClientRole(clientKey)) {
      return {
        mode: 'supabase', url, clientKey,
        canSignUp: environment.signupEnabled?.trim().toLowerCase() !== 'false',
        demoLoginAvailable: false, configurationNotice: null,
      };
    }
    return { mode: 'unavailable', demoLoginAvailable: false, canSignUp: false,
      configurationNotice: 'Supabase settings were rejected. Use a hosted HTTPS or local URL and a public anon/publishable key; never a service-role key.' };
  }

  if (requestedMode && requestedMode !== 'local-supabase') {
    const notice = `Unknown backend mode "${requestedMode}". Choose demo, supabase or local-supabase.`;
    return {
      mode: 'unavailable',
      demoLoginAvailable: false,
      canSignUp: false,
      configurationNotice: notice,
    };
  }

  if (localSupabaseIsConfigured) {
    return {
      mode: 'local-supabase',
      url,
      clientKey,
      canSignUp: environment.isDevelopmentBuild && environment.localSignupEnabled === 'true',
      demoLoginAvailable: false,
      configurationNotice: environment.isDevelopmentBuild && environment.localSignupEnabled !== 'true'
        ? LOCAL_SIGNUP_NOTICE
        : null,
    };
  }

  const localModeNotice = requestedMode === 'local-supabase'
    ? 'Local Supabase was requested but is not configured with a reachable local URL and public key. No demo data was loaded.'
    : rejectedSupabaseNotice;

  return {
    mode: 'unavailable',
    demoLoginAvailable: false,
    canSignUp: false,
    configurationNotice: localModeNotice
      ?? 'Local sign-in is not configured. Start local Supabase or explicitly select the synthetic demo for development.',
  };
}

export function getBuildAuthEnvironment(): AuthEnvironment {
  const isDevelopmentBuild = typeof __DEV__ !== 'undefined' && __DEV__;

  return {
    isDevelopmentBuild,
    platform: resolvePlatform(),
    // Expo statically inlines only direct EXPO_PUBLIC property references.
    backendMode: process.env.EXPO_PUBLIC_BACKEND_MODE,
    demoAuth: process.env.EXPO_PUBLIC_DEMO_AUTH,
    allowPreviewDemo: process.env.EXPO_PUBLIC_ALLOW_PREVIEW_DEMO,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    localSignupEnabled: process.env.EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED,
    signupEnabled: process.env.EXPO_PUBLIC_SIGNUP_ENABLED,
  };
}

function resolvePlatform(): RuntimePlatform {
  const platform: string = Platform.OS;
  return platform === 'android' || platform === 'ios' || platform === 'web' ? platform : 'other';
}
