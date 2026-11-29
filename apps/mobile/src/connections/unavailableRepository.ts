import { ConnectionFailure } from '@/src/connections/errors';
import type {
  CommunityConnectionResult,
  CommunityConnectionSnapshot,
  CommunityConnectionsRepository,
} from '@/src/connections/types';

/** Connection routes remain fail-closed when neither demo nor local Supabase mode is selected. */
export class UnavailableConnectionsRepository implements CommunityConnectionsRepository {
  async getConnections(): Promise<CommunityConnectionSnapshot> {
    throw new ConnectionFailure('BACKEND_UNAVAILABLE', 'Community connections are unavailable in this build.');
  }

  async requestConnection(_input: { targetUserId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    throw new ConnectionFailure('BACKEND_UNAVAILABLE', 'Community connections are unavailable in this build.');
  }

  async acceptRequest(_input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    throw new ConnectionFailure('BACKEND_UNAVAILABLE', 'Community connections are unavailable in this build.');
  }

  async rejectRequest(_input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    throw new ConnectionFailure('BACKEND_UNAVAILABLE', 'Community connections are unavailable in this build.');
  }
}
