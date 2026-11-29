import type { KeyValueStorage } from '@/src/auth/storage';
import { DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import { DemoConnectionsRepository, DEMO_CONNECTIONS_STORAGE_KEY } from '@/src/connections/demoRepository';
import { createIdempotencyKey } from '@/src/ugc/idempotency';

class MemoryStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

const ariId = '00000000-0000-4000-8000-000000000005';
const kitoId = '00000000-0000-4000-8000-000000000006';
const demoRequestId = '00000000-0000-4000-8000-000000800000';

function makeRepository(storage = new MemoryStorage(), options: ConstructorParameters<typeof DemoConnectionsRepository>[1] = {}) {
  return { storage, repository: new DemoConnectionsRepository(storage, options) };
}

describe('fictional local community connections repository', () => {
  it('starts with no accepted Mukwanos, a synthetic incoming request, and fictional candidates', async () => {
    const { repository } = makeRepository();
    const connections = await repository.getConnections();

    expect(connections.accepted).toEqual([]);
    expect(connections.incoming).toEqual([expect.objectContaining({
      requestId: demoRequestId,
      userId: ariId,
      displayName: 'Ari Example',
    })]);
    expect(connections.candidates.map((person) => person.displayName)).toEqual([
      'Kito Sample', 'Nia Demo', 'Lumi Example',
    ]);
    expect(JSON.stringify(connections)).not.toContain('bio');
  });

  it('accepts and rejects only received requests, with repeated actions remaining idempotent', async () => {
    const { repository } = makeRepository();
    const acceptKey = createIdempotencyKey();
    const accepted = await repository.acceptRequest({ requestId: demoRequestId, idempotencyKey: acceptKey });
    const acceptedReplay = await repository.acceptRequest({ requestId: demoRequestId, idempotencyKey: acceptKey });

    expect(accepted).toMatchObject({ requestId: demoRequestId, status: 'accepted', idempotent: false });
    expect(acceptedReplay).toEqual({ ...accepted, idempotent: true });
    expect((await repository.getConnections()).accepted).toEqual([expect.objectContaining({ userId: ariId })]);

    await expect(repository.rejectRequest({ requestId: demoRequestId, idempotencyKey: createIdempotencyKey() })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    await expect(repository.acceptRequest({ requestId: '00000000-0000-4000-8000-000000800001', idempotencyKey: createIdempotencyKey() })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('creates a single outgoing request on repeat and persists it across repository instances', async () => {
    const { storage, repository } = makeRepository();
    const key = createIdempotencyKey();
    const first = await repository.requestConnection({ targetUserId: kitoId, idempotencyKey: key });
    const replay = await repository.requestConnection({ targetUserId: kitoId, idempotencyKey: key });
    const retryWithNewKey = await repository.requestConnection({ targetUserId: kitoId, idempotencyKey: createIdempotencyKey() });
    const nextRepository = new DemoConnectionsRepository(storage);
    const connections = await nextRepository.getConnections();

    expect(first).toMatchObject({ status: 'pending', idempotent: false });
    expect(replay).toEqual({ ...first, idempotent: true });
    expect(retryWithNewKey).toEqual({ ...first, idempotent: true });
    expect(connections.outgoing).toEqual([expect.objectContaining({ requestId: first.requestId, userId: kitoId })]);
    expect(connections.candidates.map((person) => person.userId)).not.toContain(kitoId);
    expect(await storage.getItem(DEMO_CONNECTIONS_STORAGE_KEY)).not.toBeNull();
  });

  it('rejects self-requests, cross-direction duplicates, and idempotency-key reuse with a changed intent', async () => {
    const { repository } = makeRepository();
    const key = createIdempotencyKey();
    await repository.requestConnection({ targetUserId: kitoId, idempotencyKey: key });

    await expect(repository.requestConnection({ targetUserId: kitoId, idempotencyKey: key })).resolves.toMatchObject({ idempotent: true });
    await expect(repository.requestConnection({ targetUserId: DEMO_USER_ID, idempotencyKey: createIdempotencyKey() })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    await expect(repository.requestConnection({ targetUserId: ariId, idempotencyKey: createIdempotencyKey() })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    await expect(repository.requestConnection({ targetUserId: '00000000-0000-4000-8000-000000000007', idempotencyKey: key })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('declines a request without listing it as an accepted connection', async () => {
    const { repository } = makeRepository();
    const result = await repository.rejectRequest({ requestId: demoRequestId, idempotencyKey: createIdempotencyKey() });
    const connections = await repository.getConnections();

    expect(result).toMatchObject({ status: 'rejected', idempotent: false });
    expect(connections.accepted).toEqual([]);
    expect(connections.incoming).toEqual([]);
  });

  it('filters both directions of blocks and refuses requests to blocked people', async () => {
    const { repository } = makeRepository(new MemoryStorage(), {
      blockedPairs: [
        { blockerUserId: kitoId, blockedUserId: DEMO_USER_ID },
        { blockerUserId: DEMO_USER_ID, blockedUserId: '00000000-0000-4000-8000-000000000007' },
      ],
    });
    const connections = await repository.getConnections();

    expect(connections.candidates.map((person) => person.userId)).toEqual(['00000000-0000-4000-8000-000000000008']);
    await expect(repository.requestConnection({ targetUserId: kitoId, idempotencyKey: createIdempotencyKey() })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });
});
