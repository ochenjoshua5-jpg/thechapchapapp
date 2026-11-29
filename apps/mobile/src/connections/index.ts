export { DemoConnectionsRepository, DEMO_CONNECTIONS_STORAGE_KEY } from '@/src/connections/demoRepository';
export { LocalSupabaseConnectionsRepository } from '@/src/connections/localSupabaseRepository';
export { UnavailableConnectionsRepository } from '@/src/connections/unavailableRepository';
export { ConnectionFailure } from '@/src/connections/errors';
export type {
  CommunityConnectionCandidate,
  CommunityConnectionEntry,
  CommunityConnectionResult,
  CommunityConnectionSnapshot,
  CommunityConnectionStatus,
  CommunityConnectionsRepository,
} from '@/src/connections/types';
