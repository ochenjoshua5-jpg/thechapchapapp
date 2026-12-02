import { resolveAuthConfiguration, getBuildAuthEnvironment } from '@/src/auth/config';
import { DEMO_SESSION_KEY, DemoAuthRepository } from '@/src/auth/demoAuthRepository';
import { createLocalSupabaseClient, LocalSupabaseAuthRepository } from '@/src/auth/localSupabaseRepository';
import { UnavailableAuthRepository } from '@/src/auth/unavailableAuthRepository';
import { appDataStorage, authStorage, type KeyValueStorage } from '@/src/auth/storage';
import type { AuthEnvironment } from '@/src/auth/config';
import type { AuthRepository } from '@/src/auth/types';
import { SELECTED_CAMPUS_KEY } from '@/src/backend/catalogConstants';
import { DemoBackendRepository } from '@/src/backend/demoRepository';
import { LocalSupabaseBackendRepository } from '@/src/backend/localSupabaseRepository';
import { UnavailableBackendRepository } from '@/src/backend/unavailableRepository';
import type { BackendRepository } from '@/src/backend/types';
import { DemoOnboardingRepository } from '@/src/onboarding/demoRepository';
import { LocalSupabaseOnboardingRepository } from '@/src/onboarding/localSupabaseRepository';
import { UnavailableOnboardingRepository } from '@/src/onboarding/unavailableRepository';
import type { OnboardingRepository } from '@/src/onboarding/types';
import { DemoProfileRepository } from '@/src/profile/demoRepository';
import { LocalSupabaseProfileRepository } from '@/src/profile/localSupabaseRepository';
import { UnavailableProfileRepository } from '@/src/profile/unavailableRepository';
import type { ProfileRepository } from '@/src/profile/types';
import { clearUgcComposerDraft } from '@/src/ugc/draftStorage';
import { DemoUgcRepository } from '@/src/ugc/demoRepository';
import { LocalSupabaseUgcRepository } from '@/src/ugc/localSupabaseRepository';
import { UnavailableUgcRepository } from '@/src/ugc/unavailableRepository';
import type { UgcRepository } from '@/src/ugc/types';
import { DemoConnectionsRepository } from '@/src/connections/demoRepository';
import { LocalSupabaseConnectionsRepository } from '@/src/connections/localSupabaseRepository';
import { UnavailableConnectionsRepository } from '@/src/connections/unavailableRepository';
import type { CommunityConnectionsRepository } from '@/src/connections/types';
import { DemoSafetyRepository } from '@/src/safety/demoRepository';
import { LocalSupabaseSafetyRepository } from '@/src/safety/localSupabaseRepository';
import { UnavailableSafetyRepository } from '@/src/safety/unavailableRepository';
import type { SafetyRepository } from '@/src/safety/types';
import { DemoChatRepository } from '@/src/chat/demoRepository';
import { DisabledChatRepository } from '@/src/chat/disabledRepository';
import type { ChatRepository } from '@/src/chat/types';
import { DemoNotificationsRepository } from '@/src/notifications/demoRepository';
import { LocalSupabaseNotificationsRepository } from '@/src/notifications/localSupabaseRepository';
import { DisabledNotificationsRepository } from '@/src/notifications/disabledRepository';
import type { NotificationsRepository } from '@/src/notifications/types';
import { SupabaseModerationRepository } from '@/src/moderation/repository';
import type { ModerationRepository } from '@/src/moderation/repository';

export type RuntimeRepositories = {
  authRepository: AuthRepository;
  backendRepository: BackendRepository;
  onboardingRepository: OnboardingRepository;
  profileRepository: ProfileRepository;
  ugcRepository: UgcRepository;
  connectionsRepository: CommunityConnectionsRepository;
  safetyRepository: SafetyRepository;
  chatRepository: ChatRepository;
  notificationsRepository: NotificationsRepository;
  moderationRepository: ModerationRepository | null;
};

/** Resolve one mode for auth and data, sharing the same Supabase client when local mode is selected. */
export function createRuntimeRepositories(
  environment: AuthEnvironment = getBuildAuthEnvironment(),
  storage: KeyValueStorage = authStorage,
  dataStorage: KeyValueStorage = appDataStorage,
): RuntimeRepositories {
  // Existing repositories check the session marker; route only that key to secure storage.
  const demoStorage: KeyValueStorage = {
    getItem: (key) => (key === DEMO_SESSION_KEY ? storage : dataStorage).getItem(key),
    setItem: (key, value) => (key === DEMO_SESSION_KEY ? storage : dataStorage).setItem(key, value),
    removeItem: (key) => (key === DEMO_SESSION_KEY ? storage : dataStorage).removeItem(key),
  };
  const configuration = resolveAuthConfiguration(environment);

  if (configuration.mode === 'local-supabase' || configuration.mode === 'supabase') {
    const client = createLocalSupabaseClient(configuration.url, configuration.clientKey, storage);
    const clearLocalData = async () => {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (data.session) await clearUgcComposerDraft(dataStorage, data.session.user.id);
      await dataStorage.removeItem(SELECTED_CAMPUS_KEY);
    };
    const localAuth = new LocalSupabaseAuthRepository(
      client, configuration.canSignUp, configuration.configurationNotice, clearLocalData, configuration.mode,
    );
    return {
      authRepository: localAuth,
      backendRepository: new LocalSupabaseBackendRepository(
        client,
        dataStorage,
        configuration.configurationNotice,
        configuration.mode,
      ),
      onboardingRepository: new LocalSupabaseOnboardingRepository(
        client,
        configuration.configurationNotice,
      ),
      profileRepository: new LocalSupabaseProfileRepository(
        client,
        configuration.configurationNotice,
        () => localAuth.signOut(),
      ),
      ugcRepository: new LocalSupabaseUgcRepository(client),
      connectionsRepository: new LocalSupabaseConnectionsRepository(client),
      safetyRepository: new LocalSupabaseSafetyRepository(client),
      // Chat remains closed for every real/local-Supabase account until a reviewed server policy exists.
      chatRepository: new DisabledChatRepository(),
      notificationsRepository: new LocalSupabaseNotificationsRepository(client),
      moderationRepository: new SupabaseModerationRepository(client),
    };
  }

  if (configuration.mode === 'demo') {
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

  return {
    authRepository: new UnavailableAuthRepository(configuration.configurationNotice ?? 'Backend unavailable.'),
    backendRepository: new UnavailableBackendRepository(configuration.configurationNotice),
    onboardingRepository: new UnavailableOnboardingRepository(configuration.configurationNotice),
    profileRepository: new UnavailableProfileRepository(configuration.configurationNotice),
    ugcRepository: new UnavailableUgcRepository(),
    connectionsRepository: new UnavailableConnectionsRepository(),
    safetyRepository: new UnavailableSafetyRepository(),
    chatRepository: new DisabledChatRepository(),
    notificationsRepository: new DisabledNotificationsRepository(),
    moderationRepository: null,
  };
}

const runtimeRepositories = createRuntimeRepositories();

export const authRepository = runtimeRepositories.authRepository;
export const backendRepository = runtimeRepositories.backendRepository;
export const onboardingRepository = runtimeRepositories.onboardingRepository;
export const profileRepository = runtimeRepositories.profileRepository;
export const ugcRepository = runtimeRepositories.ugcRepository;
export const connectionsRepository = runtimeRepositories.connectionsRepository;
export const safetyRepository = runtimeRepositories.safetyRepository;
export const chatRepository = runtimeRepositories.chatRepository;
export const notificationsRepository = runtimeRepositories.notificationsRepository;
export const moderationRepository = runtimeRepositories.moderationRepository;
