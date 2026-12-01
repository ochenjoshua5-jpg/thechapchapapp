import type { SupabaseClient } from '@supabase/supabase-js';

import { LocalSupabaseSafetyRepository } from '@/src/safety/localSupabaseRepository';
import { SafetyFailure } from '@/src/safety/errors';

function makeClient(data: unknown, error: unknown = null) {
  const rpc = jest.fn().mockResolvedValue({ data, error });
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

const profileTarget = {
  type: 'profile' as const,
  id: '00000000-0000-4000-8000-000000000005',
  label: 'Ari Example',
};

describe('local Supabase Safety Centre repository', () => {
  it('uses only explicit safety RPCs and keeps reporter status projection free of evidence', async () => {
    const { client, rpc } = makeClient({
      reports: [{
        reportId: '00000000-0000-4000-8000-000000000901',
        status: 'open',
        createdAt: '2026-11-29T10:00:00.000Z',
        updatedAt: '2026-11-29T10:00:00.000Z',
        reporterUserId: 'must-not-be-projected',
        details: 'must-not-be-projected',
      }],
      blockedUsers: [{
        userId: '00000000-0000-4000-8000-000000000005',
        displayName: 'Ari Example',
        createdAt: '2026-11-29T10:00:00.000Z',
        reporterUserId: 'must-not-be-projected',
      }],
    });
    const repository = new LocalSupabaseSafetyRepository(client);
    const snapshot = await repository.getMySafetyCentre();

    expect(rpc).toHaveBeenCalledWith('get_my_safety_centre');
    expect(snapshot).toEqual({
      reports: [{
        reportId: '00000000-0000-4000-8000-000000000901',
        status: 'open',
        createdAt: '2026-11-29T10:00:00.000Z',
        updatedAt: '2026-11-29T10:00:00.000Z',
      }],
      blockedUsers: [{ userId: '00000000-0000-4000-8000-000000000005', displayName: 'Ari Example' }],
    });
    expect(JSON.stringify(snapshot)).not.toMatch(/must-not-be-projected|details|reporterUserId/i);
  });

  it('submits only validated fields to the server report API', async () => {
    const { client, rpc } = makeClient({
      reportId: '00000000-0000-4000-8000-000000000901',
      status: 'open',
      createdAt: '2026-11-29T10:00:00.000Z',
      blocked: true,
      reporterUserId: 'unexpected',
      details: 'unexpected',
    });
    const repository = new LocalSupabaseSafetyRepository(client);
    const result = await repository.createReport({
      target: profileTarget,
      category: 'bullying',
      details: '  It happened more than once.  ',
      blockSubject: true,
    });

    expect(rpc).toHaveBeenCalledWith('create_safety_report', {
      p_target_type: 'profile',
      p_target_id: profileTarget.id,
      p_category: 'bullying',
      p_details: 'It happened more than once.',
      p_block_subject: true,
    });
    expect(result).toEqual({
      reportId: '00000000-0000-4000-8000-000000000901',
      status: 'open',
      createdAt: '2026-11-29T10:00:00.000Z',
      blocked: true,
    });
  });

  it('validates target, category, and evidence before making an RPC call', async () => {
    const { client, rpc } = makeClient(null);
    const repository = new LocalSupabaseSafetyRepository(client);
    await expect(repository.createReport({
      target: { ...profileTarget, id: 'not-a-uuid' },
      category: 'spam',
      blockSubject: false,
    })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createReport({
      target: profileTarget,
      category: 'other',
      details: 'x'.repeat(501),
      blockSubject: false,
    })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    for (const details of ['\nleading', 'inside\ttext', 'trailing\r', 'a\u007fb', 'a\u0085b']) {
      await expect(repository.createReport({ target: profileTarget, category: 'other', details, blockSubject: false }))
        .rejects.toMatchObject({ code: 'INVALID_INPUT' });
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it('checks capabilities and scopes block/unblock RPCs without accepting client-chosen owners', async () => {
    const { client, rpc } = makeClient({ canBlock: true });
    const repository = new LocalSupabaseSafetyRepository(client);
    await expect(repository.getTargetCapabilities({
      type: 'group', id: 'student-study-group', label: 'this group',
    })).resolves.toEqual({ canBlock: true });
    expect(rpc).toHaveBeenCalledWith('get_safety_target_capabilities', {
      p_target_type: 'group', p_target_id: 'student-study-group',
    });

    rpc.mockResolvedValueOnce({ data: { blocked: true }, error: null });
    await expect(repository.blockTarget(profileTarget)).resolves.toEqual({ blocked: true });
    expect(rpc).toHaveBeenLastCalledWith('block_safety_target', {
      p_target_type: 'profile', p_target_id: profileTarget.id,
    });

    rpc.mockResolvedValueOnce({ data: { unblocked: true }, error: null });
    await expect(repository.unblockUser(profileTarget.id)).resolves.toEqual({ unblocked: true });
    expect(rpc).toHaveBeenLastCalledWith('unblock_safety_user', { p_blocked_user_id: profileTarget.id });
  });

  it('maps authorization and rate-limit failures to stable, non-database messages', async () => {
    const unauthorized = new LocalSupabaseSafetyRepository(makeClient(null, {
      code: '42501', message: 'report evidence is secret and should never escape',
    }).client);
    const rateLimited = new LocalSupabaseSafetyRepository(makeClient(null, {
      code: 'P0001', message: 'private limit internals',
    }).client);

    await expect(unauthorized.getMySafetyCentre()).rejects.toMatchObject<Partial<SafetyFailure>>({
      code: 'FORBIDDEN',
      message: 'That safety action is not available for this item or account.',
    });
    await expect(unauthorized.getMySafetyCentre()).rejects.not.toThrow('report evidence');
    await expect(rateLimited.createReport({
      target: profileTarget, category: 'spam', blockSubject: false,
    })).rejects.toMatchObject({ code: 'RATE_LIMITED', retryable: true });
  });
});
