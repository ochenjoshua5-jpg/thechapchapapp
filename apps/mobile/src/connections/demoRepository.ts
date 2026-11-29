import { DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { ConnectionFailure } from '@/src/connections/errors';
import { DEMO_CONNECTIONS_STORAGE_KEY } from '@/src/connections/demoStorage';
import { getDemoBlockedUserIds } from '@/src/safety/demoRepository';
import { DEMO_SAFETY_PEOPLE } from '@/src/safety/demoData';
import type {
  CommunityConnectionCandidate,
  CommunityConnectionEntry,
  CommunityConnectionResult,
  CommunityConnectionSnapshot,
  CommunityConnectionStatus,
  CommunityConnectionsRepository,
} from '@/src/connections/types';
import { isIdempotencyKey } from '@/src/ugc/idempotency';

export { DEMO_CONNECTIONS_STORAGE_KEY };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEMO_INCOMING_REQUEST_ID = '00000000-0000-4000-8000-000000800000';
const MAX_CANDIDATES = 50;

const DEMO_PEOPLE: readonly CommunityConnectionCandidate[] = DEMO_SAFETY_PEOPLE;

const PERSON_BY_ID = new Map(DEMO_PEOPLE.map((person) => [person.userId, person]));

type DemoRequest = {
  requestId: string;
  requesterUserId: string;
  recipientUserId: string;
  status: CommunityConnectionStatus;
  createdAt: string;
  respondedAt: string | null;
};

type DemoLedgerEntry = {
  idempotencyKey: string;
  operation: 'request' | 'accept' | 'reject';
  payloadId: string;
  result: CommunityConnectionResult;
};

type DemoState = {
  version: 1;
  nextId: number;
  requests: DemoRequest[];
  ledger: DemoLedgerEntry[];
};

export type DemoConnectionsOptions = {
  /** Synthetic test-only block fixtures. Either direction blocks the pair. */
  blockedPairs?: { blockerUserId: string; blockedUserId: string }[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidInputFailure(): ConnectionFailure {
  return new ConnectionFailure('INVALID_INPUT', 'That community connection request is not valid. Refresh the list and try again.');
}

function conflictFailure(): ConnectionFailure {
  return new ConnectionFailure('CONFLICT', 'That request already exists or its retry key was used for another action. Refresh and try again.');
}

function initialState(): DemoState {
  return {
    version: 1,
    nextId: 800001,
    requests: [{
      requestId: DEMO_INCOMING_REQUEST_ID,
      requesterUserId: DEMO_PEOPLE[0]!.userId,
      recipientUserId: DEMO_USER_ID,
      status: 'pending',
      createdAt: '2026-11-29T09:00:00.000Z',
      respondedAt: null,
    }],
    ledger: [],
  };
}

function isValidRequest(value: unknown): value is DemoRequest {
  return isRecord(value)
    && typeof value.requestId === 'string'
    && UUID_PATTERN.test(value.requestId)
    && typeof value.requesterUserId === 'string'
    && UUID_PATTERN.test(value.requesterUserId)
    && typeof value.recipientUserId === 'string'
    && UUID_PATTERN.test(value.recipientUserId)
    && value.requesterUserId !== value.recipientUserId
    && (value.status === 'pending' || value.status === 'accepted' || value.status === 'rejected')
    && typeof value.createdAt === 'string'
    && Number.isFinite(Date.parse(value.createdAt))
    && (value.respondedAt === null || typeof value.respondedAt === 'string' && Number.isFinite(Date.parse(value.respondedAt)))
    && (value.status === 'pending' ? value.respondedAt === null : value.respondedAt !== null);
}

function isValidLedgerEntry(value: unknown): value is DemoLedgerEntry {
  return isRecord(value)
    && typeof value.idempotencyKey === 'string'
    && isIdempotencyKey(value.idempotencyKey)
    && (value.operation === 'request' || value.operation === 'accept' || value.operation === 'reject')
    && typeof value.payloadId === 'string'
    && UUID_PATTERN.test(value.payloadId)
    && isRecord(value.result)
    && typeof value.result.requestId === 'string'
    && UUID_PATTERN.test(value.result.requestId)
    && (value.result.status === 'pending' || value.result.status === 'accepted' || value.result.status === 'rejected')
    && typeof value.result.idempotent === 'boolean';
}

function parseState(value: unknown): DemoState | null {
  if (
    !isRecord(value)
    || value.version !== 1
    || !Number.isInteger(value.nextId)
    || (value.nextId as number) < 800001
    || !Array.isArray(value.requests)
    || !Array.isArray(value.ledger)
    || !value.requests.every(isValidRequest)
    || !value.ledger.every(isValidLedgerEntry)
  ) return null;

  const requests = value.requests as DemoRequest[];
  const ledger = value.ledger as DemoLedgerEntry[];
  if (
    new Set(requests.map((request) => request.requestId)).size !== requests.length
    || requests.some((request) => (
      request.requesterUserId !== DEMO_USER_ID && !PERSON_BY_ID.has(request.requesterUserId)
    ) || (
      request.recipientUserId !== DEMO_USER_ID && !PERSON_BY_ID.has(request.recipientUserId)
    ))
    || new Set(ledger.map((entry) => entry.idempotencyKey)).size !== ledger.length
  ) return null;

  return { version: 1, nextId: value.nextId as number, requests, ledger };
}

function createDemoUuid(value: number): string {
  return `00000000-0000-4000-8000-${String(value).padStart(12, '0')}`;
}

function toEntry(request: DemoRequest, userId: string): CommunityConnectionEntry | null {
  const peerId = request.requesterUserId === userId ? request.recipientUserId : request.requesterUserId;
  const peer = PERSON_BY_ID.get(peerId);
  if (!peer) return null;
  return {
    requestId: request.requestId,
    userId: peer.userId,
    displayName: peer.displayName,
    createdAt: request.respondedAt ?? request.createdAt,
  };
}

/** Fictional-only, local persistence for visual and interaction testing; not a shared user backend. */
export class DemoConnectionsRepository implements CommunityConnectionsRepository {
  private actionQueue: Promise<void> = Promise.resolve();
  private readonly blockedPairs: readonly { blockerUserId: string; blockedUserId: string }[];

  constructor(
    private readonly storage: KeyValueStorage,
    options: DemoConnectionsOptions = {},
  ) {
    this.blockedPairs = options.blockedPairs ?? [];
  }

  async getConnections(): Promise<CommunityConnectionSnapshot> {
    await this.actionQueue;
    const state = await this.readState();
    const dynamicBlockedIds = new Set(await getDemoBlockedUserIds(this.storage));
    const visibleRequests = state.requests.filter((request) => !this.isBlockedWithDynamic(
      request.requesterUserId,
      request.recipientUserId,
      dynamicBlockedIds,
    ));
    const accepted = visibleRequests
      .filter((request) => request.status === 'accepted')
      .map((request) => toEntry(request, DEMO_USER_ID))
      .filter((entry): entry is CommunityConnectionEntry => entry !== null)
      .sort((left, right) => left.displayName.localeCompare(right.displayName, 'en'));
    const incoming = visibleRequests
      .filter((request) => request.status === 'pending' && request.recipientUserId === DEMO_USER_ID)
      .map((request) => toEntry(request, DEMO_USER_ID))
      .filter((entry): entry is CommunityConnectionEntry => entry !== null)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const outgoing = visibleRequests
      .filter((request) => request.status === 'pending' && request.requesterUserId === DEMO_USER_ID)
      .map((request) => toEntry(request, DEMO_USER_ID))
      .filter((entry): entry is CommunityConnectionEntry => entry !== null)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const relatedUserIds = new Set(visibleRequests
      .filter((request) => request.requesterUserId === DEMO_USER_ID || request.recipientUserId === DEMO_USER_ID)
      .map((request) => request.requesterUserId === DEMO_USER_ID ? request.recipientUserId : request.requesterUserId));
    const candidates = DEMO_PEOPLE
      .filter((person) => person.userId !== DEMO_USER_ID
        && !relatedUserIds.has(person.userId)
        && !this.isBlockedWithDynamic(DEMO_USER_ID, person.userId, dynamicBlockedIds))
      .slice(0, MAX_CANDIDATES)
      .map((person) => ({ ...person }));

    return { accepted, incoming, outgoing, candidates };
  }

  async requestConnection(input: { targetUserId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    if (!UUID_PATTERN.test(input.targetUserId) || !isIdempotencyKey(input.idempotencyKey)) throw invalidInputFailure();
    if (input.targetUserId === DEMO_USER_ID) throw invalidInputFailure();
    const dynamicBlockedIds = new Set(await getDemoBlockedUserIds(this.storage));
    if (!PERSON_BY_ID.has(input.targetUserId)
      || this.isBlockedWithDynamic(DEMO_USER_ID, input.targetUserId, dynamicBlockedIds)) {
      throw new ConnectionFailure('FORBIDDEN', 'Community connections are not available for this person.');
    }

    return this.mutate((state) => {
      const replay = this.getReplay(state, input.idempotencyKey, 'request', input.targetUserId);
      if (replay) return replay;

      const existing = state.requests.find((request) => (
        request.requesterUserId === DEMO_USER_ID && request.recipientUserId === input.targetUserId
      ) || (
        request.requesterUserId === input.targetUserId && request.recipientUserId === DEMO_USER_ID
      ));
      if (existing) {
        if (existing.requesterUserId !== DEMO_USER_ID) throw conflictFailure();
        const result = { requestId: existing.requestId, status: existing.status, idempotent: true };
        this.saveLedger(state, input.idempotencyKey, 'request', input.targetUserId, result);
        return result;
      }

      const result: CommunityConnectionResult = {
        requestId: createDemoUuid(state.nextId++),
        status: 'pending',
        idempotent: false,
      };
      state.requests.push({
        requestId: result.requestId,
        requesterUserId: DEMO_USER_ID,
        recipientUserId: input.targetUserId,
        status: 'pending',
        createdAt: new Date().toISOString(),
        respondedAt: null,
      });
      this.saveLedger(state, input.idempotencyKey, 'request', input.targetUserId, result);
      return result;
    });
  }

  async acceptRequest(input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    if (!UUID_PATTERN.test(input.requestId) || !isIdempotencyKey(input.idempotencyKey)) throw invalidInputFailure();
    const dynamicBlockedIds = new Set(await getDemoBlockedUserIds(this.storage));
    return this.mutate((state) => {
      const replay = this.getReplay(state, input.idempotencyKey, 'accept', input.requestId);
      if (replay) return replay;
      const request = state.requests.find((item) => item.requestId === input.requestId);
      if (!request) throw new ConnectionFailure('NOT_FOUND', 'That community request is no longer available. Refresh and try again.');
      if (request.recipientUserId !== DEMO_USER_ID) {
        throw new ConnectionFailure('FORBIDDEN', 'Only the person who received the request can respond to it.');
      }
      if (this.isBlockedWithDynamic(DEMO_USER_ID, request.requesterUserId, dynamicBlockedIds)) {
        throw new ConnectionFailure('FORBIDDEN', 'Community connections are not available for this person.');
      }
      if (request.status === 'rejected') throw conflictFailure();
      const idempotent = request.status === 'accepted';
      if (!idempotent) {
        request.status = 'accepted';
        request.respondedAt = new Date().toISOString();
      }
      const result: CommunityConnectionResult = { requestId: request.requestId, status: 'accepted', idempotent };
      this.saveLedger(state, input.idempotencyKey, 'accept', input.requestId, result);
      return result;
    });
  }

  async rejectRequest(input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult> {
    if (!UUID_PATTERN.test(input.requestId) || !isIdempotencyKey(input.idempotencyKey)) throw invalidInputFailure();
    const dynamicBlockedIds = new Set(await getDemoBlockedUserIds(this.storage));
    return this.mutate((state) => {
      const replay = this.getReplay(state, input.idempotencyKey, 'reject', input.requestId);
      if (replay) return replay;
      const request = state.requests.find((item) => item.requestId === input.requestId);
      if (!request) throw new ConnectionFailure('NOT_FOUND', 'That community request is no longer available. Refresh and try again.');
      if (request.recipientUserId !== DEMO_USER_ID) {
        throw new ConnectionFailure('FORBIDDEN', 'Only the person who received the request can respond to it.');
      }
      if (this.isBlockedWithDynamic(DEMO_USER_ID, request.requesterUserId, dynamicBlockedIds)) {
        throw new ConnectionFailure('FORBIDDEN', 'Community connections are not available for this person.');
      }
      if (request.status === 'accepted') throw conflictFailure();
      const idempotent = request.status === 'rejected';
      if (!idempotent) {
        request.status = 'rejected';
        request.respondedAt = new Date().toISOString();
      }
      const result: CommunityConnectionResult = { requestId: request.requestId, status: 'rejected', idempotent };
      this.saveLedger(state, input.idempotencyKey, 'reject', input.requestId, result);
      return result;
    });
  }

  private async readState(): Promise<DemoState> {
    const raw = await this.storage.getItem(DEMO_CONNECTIONS_STORAGE_KEY);
    if (raw === null) return initialState();
    try {
      return parseState(JSON.parse(raw)) ?? initialState();
    } catch {
      return initialState();
    }
  }

  private async mutate<T>(operation: (state: DemoState) => T): Promise<T> {
    let result!: T;
    const work = this.actionQueue.then(async () => {
      const state = await this.readState();
      result = operation(state);
      await this.storage.setItem(DEMO_CONNECTIONS_STORAGE_KEY, JSON.stringify(state));
    });
    this.actionQueue = work.then(() => undefined, () => undefined);
    await work;
    return result;
  }

  private getReplay(
    state: DemoState,
    idempotencyKey: string,
    operation: DemoLedgerEntry['operation'],
    payloadId: string,
  ): CommunityConnectionResult | null {
    const previous = state.ledger.find((entry) => entry.idempotencyKey === idempotencyKey);
    if (!previous) return null;
    if (previous.operation !== operation || previous.payloadId !== payloadId) throw conflictFailure();
    return { ...previous.result, idempotent: true };
  }

  private saveLedger(
    state: DemoState,
    idempotencyKey: string,
    operation: DemoLedgerEntry['operation'],
    payloadId: string,
    result: CommunityConnectionResult,
  ): void {
    state.ledger.push({ idempotencyKey, operation, payloadId, result });
  }

  private isBlockedWithDynamic(
    firstUserId: string,
    secondUserId: string,
    dynamicBlockedIds: ReadonlySet<string>,
  ): boolean {
    return this.isBlocked(firstUserId, secondUserId)
      || firstUserId === DEMO_USER_ID && dynamicBlockedIds.has(secondUserId)
      || secondUserId === DEMO_USER_ID && dynamicBlockedIds.has(firstUserId);
  }

  private isBlocked(firstUserId: string, secondUserId: string): boolean {
    return this.blockedPairs.some((pair) => (
      pair.blockerUserId === firstUserId && pair.blockedUserId === secondUserId
    ) || (
      pair.blockerUserId === secondUserId && pair.blockedUserId === firstUserId
    ));
  }
}
