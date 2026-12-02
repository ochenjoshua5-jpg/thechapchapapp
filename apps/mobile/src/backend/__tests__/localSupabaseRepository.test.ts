import type { SupabaseClient } from '@supabase/supabase-js';

import { BackendFailure } from '@/src/backend/errors';
import { LocalSupabaseBackendRepository } from '@/src/backend/localSupabaseRepository';
import type { KeyValueStorage } from '@/src/auth/storage';

class MemoryStorage implements KeyValueStorage {
  private values = new Map<string, string>();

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

function makeClient(
  rows: Record<string, unknown[]> = {},
  queryError: unknown = null,
  rpcData: unknown = null,
  rpcError: unknown = null,
): SupabaseClient {
  const from = jest.fn((table: string) => {
    const query = {
      select: jest.fn(),
      order: jest.fn(),
    };
    query.select.mockReturnValue(query);
    query.order.mockResolvedValue({ data: rows[table] ?? [], error: queryError });
    return query;
  });
  const rpc = jest.fn().mockResolvedValue({ data: rpcData, error: rpcError });

  return { from, rpc } as unknown as SupabaseClient;
}

const catalogRows: Record<string, unknown[]> = {
  campuses: [{ slug: 'bweyogerere', label: 'Bweyogerere' }],
  interests: [{ slug: 'reading', label: 'Reading' }],
};

const safeGroup = {
  id: 'bweyogerere-study-sprint',
  kind: 'group',
  campusSlug: 'bweyogerere',
  title: 'Study Sprint Circle',
  summary: 'A safe community group.',
  interestSlugs: ['reading', 'study-skills'],
};

describe('local Supabase community discovery repository', () => {
  it('reads the catalogue and calls only the discovery RPC, not profile tables', async () => {
    const client = makeClient(catalogRows, null, { items: [safeGroup], nextCursor: null });
    const repository = new LocalSupabaseBackendRepository(client, new MemoryStorage());

    expect(repository.mode).toBe('local-supabase');
    expect(await repository.getCampuses()).toEqual([{ slug: 'bweyogerere', label: 'Bweyogerere' }]);
    expect(await repository.getInterests()).toEqual([{ slug: 'reading', label: 'Reading' }]);
    expect(await repository.discoverCommunity('bweyogerere', 'reading', null)).toEqual({
      items: [{
        id: 'bweyogerere-study-sprint',
        kind: 'group',
        campusSlug: 'bweyogerere',
        title: 'Study Sprint Circle',
        summary: 'A safe community group.',
        interestSlugs: ['reading', 'study-skills'],
      }],
      nextCursor: null,
    });

    expect(client.from).toHaveBeenCalledWith('campuses');
    expect(client.from).toHaveBeenCalledWith('interests');
    expect(client.from).not.toHaveBeenCalledWith('profiles');
    expect(client.from).not.toHaveBeenCalledWith('interest_groups');
    expect(client.from).not.toHaveBeenCalledWith('group_memberships');
    expect(client.rpc).toHaveBeenCalledWith('discover_community', {
      p_campus: 'bweyogerere',
      p_interest: 'reading',
      p_cursor: null,
      p_page_size: 20,
    });
  });

  it('projects unexpected sensitive provider keys out of the runtime DTO', async () => {
    const unsafeProviderRow = {
      ...safeGroup,
      created_by_user_id: 'private-user-id',
      displayName: 'Should not leave the provider response',
      date_of_birth: '2009-01-01',
      phone: '+0000000000',
      student_id: 'SCHOOL-ID',
      precise_location: 'private coordinates',
      attractiveness_score: 99,
      romantic_compatibility: 100,
    };
    const repository = new LocalSupabaseBackendRepository(
      makeClient({}, null, { items: [unsafeProviderRow], nextCursor: 'opaque-next' }),
      new MemoryStorage(),
    );
    const page = await repository.discoverCommunity('bweyogerere', null, null);

    expect(Object.keys(page.items[0] ?? {}).sort()).toEqual([
      'campusSlug', 'id', 'interestSlugs', 'kind', 'summary', 'title',
    ]);
    expect(JSON.stringify(page)).not.toMatch(/private-user-id|2009-01-01|SCHOOL-ID|coordinates|attractiveness|romantic/i);
    expect(page.nextCursor).toBe('opaque-next');
  });

  it('rejects malformed discovery payloads rather than rendering unvalidated fields', async () => {
    const repository = new LocalSupabaseBackendRepository(
      makeClient({}, null, { items: [{ ...safeGroup, campusSlug: 'unknown-campus' }], nextCursor: null }),
      new MemoryStorage(),
    );

    await expect(repository.discoverCommunity('bweyogerere', null, null)).rejects.toMatchObject<Partial<BackendFailure>>({
      code: 'INVALID_DATA',
    });
  });

  it('maps authorization and validation RPC errors to stable messages', async () => {
    const anonymousRepository = new LocalSupabaseBackendRepository(
      makeClient({}, null, null, { code: '42501', message: 'Authentication required. Do not expose this text.' }),
      new MemoryStorage(),
    );
    const suspendedRepository = new LocalSupabaseBackendRepository(
      makeClient({}, null, null, { code: '42501', message: 'Discovery is not available for this account.' }),
      new MemoryStorage(),
    );
    const cursorRepository = new LocalSupabaseBackendRepository(
      makeClient({}, null, null, { code: '22023', message: 'Invalid discovery cursor.' }),
      new MemoryStorage(),
    );

    await expect(anonymousRepository.discoverCommunity(null, null, null)).rejects.toMatchObject({
      code: 'NOT_AUTHENTICATED',
      message: 'Sign in to discover campus groups.',
    });
    await expect(anonymousRepository.discoverCommunity(null, null, null)).rejects.not.toThrow('Do not expose');
    await expect(suspendedRepository.discoverCommunity(null, null, null)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Discovery is not available for this account.',
    });
    await expect(cursorRepository.discoverCommunity(null, null, 'bad-cursor')).rejects.toMatchObject({
      code: 'INVALID_CURSOR',
    });
  });

  it('maps provider failures without leaking database details', async () => {
    const privateError = new Error('postgres password=do-not-show private_table');
    const repository = new LocalSupabaseBackendRepository(makeClient({}, privateError), new MemoryStorage());

    await expect(repository.getCampuses()).rejects.toMatchObject<Partial<BackendFailure>>({
      code: 'BACKEND_UNAVAILABLE',
      message: expect.stringContaining('campus catalogue is unavailable'),
    });
    await expect(repository.getCampuses()).rejects.not.toThrow('do-not-show');
  });

  it('stores the campus filter locally, not in a profile row', async () => {
    const storage = new MemoryStorage();
    const repository = new LocalSupabaseBackendRepository(makeClient(catalogRows), storage);

    await repository.setSelectedCampus('lugazi');
    expect(await repository.getSelectedCampus()).toBe('lugazi');
    expect(await storage.getItem('chapchap.backend.selected-campus.v1')).toBe('lugazi');
  });
});
