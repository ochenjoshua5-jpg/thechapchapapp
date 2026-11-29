import { resolveAuthConfiguration, getBuildAuthEnvironment } from '@/src/auth/config';
import { DemoAuthRepository } from '@/src/auth/demoAuthRepository';
import { createLocalSupabaseClient, LocalSupabaseAuthRepository } from '@/src/auth/localSupabaseRepository';
import { authStorage } from '@/src/auth/storage';
import { UnavailableAuthRepository } from '@/src/auth/unavailableAuthRepository';
import type { AuthRepository } from '@/src/auth/types';

export function createAuthRepository(): AuthRepository {
  const configuration = resolveAuthConfiguration(getBuildAuthEnvironment());

  if (configuration.mode === 'local-supabase') {
    const client = createLocalSupabaseClient(configuration.url, configuration.clientKey, authStorage);
    return new LocalSupabaseAuthRepository(client, configuration.canSignUp, configuration.configurationNotice);
  }

  if (configuration.mode === 'demo') {
    return new DemoAuthRepository(authStorage, true, configuration.configurationNotice);
  }

  return new UnavailableAuthRepository(configuration.configurationNotice);
}

export const authRepository = createAuthRepository();
