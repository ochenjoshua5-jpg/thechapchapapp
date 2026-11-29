import type { SupabaseClient } from '@supabase/supabase-js';

import { ConnectionFailure } from '@/src/connections/errors';
import { LocalSupabaseConnectionsRepository } from '@/src/connections/localSupabaseRepository';

const requestId = '00000000-0000-4000-8000-000000000111';
const userId = '00000000-0000-4000-8000-000000000112';
const targetUserId = '00000000-0000-4000-8000-000000000113';
const idempotencyKey = '00000000-0000-4000-8000-000000000114';
const createdAt = '2026-11-29T12:00:00.000Z';

function makeClient(data: unknown, error: unknown = null) {
  const rpc = jest.fn().mockResolvedValue({ data, error });
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

const snapshot = {
  accepted: [{ requestId, userId, displayName: 'Ari Example', createdAt, privateBio: 'not in DTO' }],
  incoming: [],
  outgoing: [],
  candidates: [{ userId: targetUserId, displayName: 'Kito Sample', campusSlug: 'private' }],
};

describe('local Supabase community connections repository', () => {
  it('calls the private list RPC and only returns the allow-listed connection fields', async () => {
    const { client, rpc } = makeClient(snapshot);
    const repository = new LocalSupabaseConnectionsRepository(client);

    await expect(repository.getConnections()).resolves.toEqual({
      accepted: [{ requestId, userId, displayName: 'Ari Example', createdAt }],
      incoming: [],
      outgoing: [],
      candidates: [{ userId: targetUserId, displayName: 'Kito Sample' }],
    });
    expect(rpc).toHaveBeenCalledWith('get_my_community_connections');
    expect(JSON.stringify(await repository.getConnections())).not.toContain('privateBio');
  });

  it('routes request, accept, and reject through authenticated RPCs with caller-supplied idempotency keys', async () => {
    const pending = { requestId, status: 'pending', idempotent: false };
    const { client, rpc } = makeClient(pending);
    const repository = new LocalSupabaseConnectionsRepository(client);

    await expect(repository.requestConnection({ targetUserId, idempotencyKey })).resolves.toEqual(pending);
    await expect(repository.acceptRequest({ requestId, idempotencyKey })).resolves.toEqual(pending);
    await expect(repository.rejectRequest({ requestId, idempotencyKey })).resolves.toEqual(pending);

    expect(rpc).toHaveBeenNthCalledWith(1, 'request_community_connection', {
      p_target_user_id: targetUserId,
      p_idempotency_key: idempotencyKey,
    });
    expect(rpc).toHaveBeenNthCalledWith(2, 'accept_community_connection', {
      p_request_id: requestId,
      p_idempotency_key: idempotencyKey,
    });
    expect(rpc).toHaveBeenNthCalledWith(3, 'reject_community_connection', {
      p_request_id: requestId,
      p_idempotency_key: idempotencyKey,
    });
  });

  it('validates identifiers and retry keys locally and rejects malformed or over-broad response DTOs', async () => {
    const { client, rpc } = makeClient(snapshot);
    const repository = new LocalSupabaseConnectionsRepository(client);

    await expect(repository.requestConnection({ targetUserId: 'not-a-uuid', idempotencyKey })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    await expect(repository.acceptRequest({ requestId, idempotencyKey: 'bad-key' })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    expect(rpc).not.toHaveBeenCalled();

    const malformed = makeClient({ ...snapshot, accepted: [{ ...snapshot.accepted[0], userId: 'not-a-uuid' }] });
    await expect(new LocalSupabaseConnectionsRepository(malformed.client).getConnections()).rejects.toMatchObject({
      code: 'INVALID_DATA',
    });
  });

  it('maps authorization, duplicate, and provider errors to safe failures', async () => {
    const cases = [
      [{ code: '42501', message: 'Authentication required.' }, 'NOT_AUTHENTICATED'],
      [{ code: '42501', message: 'Community connections are not available.' }, 'FORBIDDEN'],
      [{ code: '22023', message: 'private validation detail' }, 'INVALID_INPUT'],
      [{ code: '23505', message: 'private unique constraint' }, 'CONFLICT'],
    ] as const;

    for (const [error, code] of cases) {
      const { client } = makeClient(null, error);
      await expect(new LocalSupabaseConnectionsRepository(client).getConnections()).rejects.toMatchObject({
        code,
        retryable: false,
      });
    }

    const { client } = makeClient(null, { code: 'XX000', message: 'private database details' });
    try {
      await new LocalSupabaseConnectionsRepository(client).getConnections();
      throw new Error('expected backend failure');
    } catch (error) {
      expect(error).toBeInstanceOf(ConnectionFailure);
      expect(error).toMatchObject({ code: 'BACKEND_UNAVAILABLE', retryable: true });
      expect((error as Error).message).not.toContain('private database details');
    }
  });
});
