import type { SupabaseClient } from '@supabase/supabase-js';

import { ConnectionFailure, connectionsUnavailableFailure } from '@/src/connections/errors';
import type {
  CommunityConnectionCandidate,
  CommunityConnectionEntry,
  CommunityConnectionResult,
  CommunityConnectionSnapshot,
  CommunityConnectionStatus,
  CommunityConnectionsRepository,
} from '@/src/connections/types';
import { isIdempotencyKey } from '@/src/ugc/idempotency';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONNECTION_STATUSES: readonly CommunityConnectionStatus[] = ['pending', 'accepted', 'rejected'];
const MAX_DISPLAY_NAME_LENGTH = 40;
const MAX_CANDIDATES = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidDataFailure(): ConnectionFailure {
  return new ConnectionFailure('INVALID_DATA', 'The community connections service returned unexpected data. Refresh and try again.');
}

function invalidInputFailure(): ConnectionFailure {
  return new ConnectionFailure('INVALID_INPUT', 'That community connection request is not valid. Refresh the list and try again.');
}

function requireUuid(value: unknown): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw invalidDataFailure();
  }
  return value;
}

function requireDisplayName(value: unknown): string {
  if (typeof value !== 'string' || value.trim() !== value || value.length < 1 || Array.from(value).length > MAX_DISPLAY_NAME_LENGTH) {
    throw invalidDataFailure();
  }
  return value;
}

function requireTimestamp(value: unknown): string {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw invalidDataFailure();
  }
  return value;
}

function toEntry(value: unknown): CommunityConnectionEntry {
  if (!isRecord(value)) throw invalidDataFailure();
  return {
    requestId: requireUuid(value.requestId),
    userId: requireUuid(value.userId),
    displayName: requireDisplayName(value.displayName),
    createdAt: requireTimestamp(value.createdAt),
  };
}

function toCandidate(value: unknown): CommunityConnectionCandidate {
  if (!isRecord(value)) throw invalidDataFailure();
  return {
    userId: requireUuid(value.userId),
    displayName: requireDisplayName(value.displayName),
  };
}

function toSnapshot(value: unknown): CommunityConnectionSnapshot {
  if (
    !isRecord(value)
    || !Array.isArray(value.accepted)
    || !Array.isArray(value.incoming)
    || !Array.isArray(value.outgoing)
    || !Array.isArray(value.candidates)
    || value.candidates.length > MAX_CANDIDATES
  ) {
    throw invalidDataFailure();
  }

  const snapshot = {
    accepted: value.accepted.map(toEntry),
    incoming: value.incoming.map(toEntry),
    outgoing: value.outgoing.map(toEntry),
    candidates: value.candidates.map(toCandidate),
  };
  const allEntryIds = [
    ...snapshot.accepted.map((entry) => entry.requestId),
    ...snapshot.incoming.map((entry) => entry.requestId),
    ...snapshot.outgoing.map((entry) => entry.requestId),
  ];
  const candidateIds = snapshot.candidates.map((candidate) => candidate.userId);
  if (new Set(allEntryIds).size !== allEntryIds.length || new Set(candidateIds).size !== candidateIds.length) {
    throw invalidDataFailure();
  }
  return snapshot;
}

function toResult(value: unknown): CommunityConnectionResult {
  if (
    !isRecord(value)
    || typeof value.idempotent !== 'boolean'
    || typeof value.status !== 'string'
    || !CONNECTION_STATUSES.includes(value.status as CommunityConnectionStatus)
  ) {
    throw invalidDataFailure();
  }
  return {
    requestId: requireUuid(value.requestId),
    status: value.status as CommunityConnectionStatus,
    idempotent: value.idempotent,
  };
}

function mapConnectionError(error: unknown): ConnectionFailure {
  if (isRecord(error) && typeof error.code === 'string') {
    const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
    if (error.code === '42501') {
      return message.includes('authentication required')
        ? new ConnectionFailure('NOT_AUTHENTICATED', 'Sign in to use community connections.')
        : new ConnectionFailure('FORBIDDEN', 'Community connections are not available for this account or person.');
    }
    if (error.code === '22023') {
      return invalidInputFailure();
    }
    if (error.code === '23505') {
      return new ConnectionFailure('CONFLICT', 'That request already exists or the retry key was used for another action. Refresh and try again.');
    }
    if (error.code === 'P0002') {
      return new ConnectionFailure('NOT_FOUND', 'That community request is no longer available. Refresh and try again.');
    }
  }
  return connectionsUnavailableFailure();
}

function validateUuid(value: string): void {
  if (!UUID_PATTERN.test(value)) throw invalidInputFailure();
}

function validateIdempotencyKey(value: string): void {
  if (!isIdempotencyKey(value)) throw invalidInputFailure();
}

/** Authenticated, narrow DTO adapter. Every read/write uses a scoped RPC, never a base table. */
export class LocalSupabaseConnectionsRepository implements CommunityConnectionsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getConnections(): Promise<CommunityConnectionSnapshot> {
    const { data, error } = await this.client.rpc('get_my_community_connections');
    if (error) throw mapConnectionError(error);
    return toSnapshot(data as unknown);
  }

  async requestConnection(input: { targetUserId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    validateUuid(input.targetUserId);
    validateIdempotencyKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('request_community_connection', {
      p_target_user_id: input.targetUserId,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) throw mapConnectionError(error);
    return toResult(data as unknown);
  }

  async acceptRequest(input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    validateUuid(input.requestId);
    validateIdempotencyKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('accept_community_connection', {
      p_request_id: input.requestId,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) throw mapConnectionError(error);
    return toResult(data as unknown);
  }

  async rejectRequest(input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    validateUuid(input.requestId);
    validateIdempotencyKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('reject_community_connection', {
      p_request_id: input.requestId,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) throw mapConnectionError(error);
    return toResult(data as unknown);
  }
}
