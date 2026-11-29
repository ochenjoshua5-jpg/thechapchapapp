export { profileRepository } from '@/src/backend/runtime';
export { DemoProfileRepository, DEMO_PROFILE_KEY_PREFIX } from '@/src/profile/demoRepository';
export { LocalSupabaseProfileRepository } from '@/src/profile/localSupabaseRepository';
export { UnavailableProfileRepository } from '@/src/profile/unavailableRepository';
export { ProfileFailure } from '@/src/profile/errors';
export { defaultProfile, parseMyProfile, validateProfileUpdate } from '@/src/profile/validation';
export type {
  InAppNotificationPreferences,
  MyProfile,
  PrivateBadge,
  PrivateBadgeKey,
  ProfileRepository,
  ProfileRepositoryMode,
  ProfileUpdate,
} from '@/src/profile/types';
