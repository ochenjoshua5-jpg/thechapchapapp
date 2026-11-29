export { BackendFailure } from '@/src/backend/errors';
export { backendRepository, onboardingRepository, createRuntimeRepositories } from '@/src/backend/runtime';
export { DemoBackendRepository, SELECTED_CAMPUS_KEY } from '@/src/backend/demoRepository';
export { LocalSupabaseBackendRepository } from '@/src/backend/localSupabaseRepository';
export type {
  BackendMode,
  BackendRepository,
  CampusOption,
  CampusSlug,
  CommunityGroup,
  FictionalMember,
  InterestOption,
  InterestSlug,
} from '@/src/backend/types';
