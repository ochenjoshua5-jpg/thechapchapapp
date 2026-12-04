// Demo-only wiring. runtime.ts loads this module lazily, and only when a build permits demo mode.
// Production (EXPO_PUBLIC_BACKEND_MODE=supabase) builds must never import this file.
import type { AuthConfiguration } from '@/src/auth/config';
import { DEMO_SESSION_KEY, DemoAuthRepository } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import type { RuntimeRepositories } from '@/src/backend/runtime';
import { DemoBackendRepository } from '@/src/backend/demoRepository';
import { DemoOnboardingRepository } from '@/src/onboarding/demoRepository';
import { DemoProfileRepository } from '@/src/profile/demoRepository';
import { DemoUgcRepository } from '@/src/ugc/demoRepository';
import { DemoConnectionsRepository } from '@/src/connections/demoRepository';
import { DemoSafetyRepository } from '@/src/safety/demoRepository';
import { DemoChatRepository } from '@/src/chat/demoRepository';
import { DemoNotificationsRepository } from '@/src/notifications/demoRepository';

export function createDemoRuntimeRepositories(
  configuration: Extract<AuthConfiguration, { mode: 'demo' }>,
  storage: KeyValueStorage,
  dataStorage: KeyValueStorage,
): RuntimeRepositories {
  // Existing repositories check the session marker; route only that key to secure storage.
  const demoStorage: KeyValueStorage = {
    getItem: (key) => (key === DEMO_SESSION_KEY ? storage : dataStorage).getItem(key),
    setItem: (key, value) => (key === DEMO_SESSION_KEY ? storage : dataStorage).setItem(key, value),
    removeItem: (key) => (key === DEMO_SESSION_KEY ? storage : dataStorage).removeItem(key),
  };
  const onboardingRepository = new DemoOnboardingRepository(demoStorage, configuration.configurationNotice);
  const connectionsRepository = new DemoConnectionsRepository(demoStorage);
  const ugcRepository = new DemoUgcRepository(demoStorage);
  const profileRepository = new DemoProfileRepository(
    demoStorage,
    onboardingRepository,
    configuration.configurationNotice,
    () => ugcRepository.clearLocalData(),
  );
  return {
    authRepository: new DemoAuthRepository(storage, true, configuration.configurationNotice, () => profileRepository.deleteMyAccount()),
    backendRepository: new DemoBackendRepository(demoStorage, configuration.configurationNotice),
    onboardingRepository,
    profileRepository,
    ugcRepository,
    connectionsRepository,
    safetyRepository: new DemoSafetyRepository(demoStorage),
    chatRepository: new DemoChatRepository(demoStorage, connectionsRepository),
    notificationsRepository: new DemoNotificationsRepository(demoStorage),
    moderationRepository: null,
  };
}
