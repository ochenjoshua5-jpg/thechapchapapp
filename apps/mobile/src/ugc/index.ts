export { DemoUgcRepository, DEMO_UGC_STORAGE_KEY } from '@/src/ugc/demoRepository';
export { LocalSupabaseUgcRepository } from '@/src/ugc/localSupabaseRepository';
export { UnavailableUgcRepository } from '@/src/ugc/unavailableRepository';
export { UgcFailure } from '@/src/ugc/errors';
export { createIdempotencyKey, isIdempotencyKey } from '@/src/ugc/idempotency';
export type {
  CampusFeedItem,
  UgcActionResult,
  UgcAuthorSubmission,
  UgcModerationState,
  UgcPollOption,
  UgcPostKind,
  UgcReactionType,
  UgcRepository,
  UgcWriteResult,
} from '@/src/ugc/types';
