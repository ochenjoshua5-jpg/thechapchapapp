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

function makeClient(rows: Record<string, unknown[]>, queryError: unknown = null): SupabaseClient {
  const from = jest.fn((table: string) => {
    const query = {
      select: jest.fn(),
      order: jest.fn(),
    };
    query.select.mockReturnValue(query);
    query.order.mockResolvedValue({ data: rows[table] ?? [], error: queryError });
    return query;
  });

  return { from } as unknown as SupabaseClient;
}

const catalogRows: Record<string, unknown[]> = {
  campuses: [{ slug: 'bweyogerere', label: 'Bweyogerere' }],
  interests: [{ slug: 'reading', label: 'Reading' }],
  community_groups: [{
    id: 'bweyogerere-study-sprint',
    title: 'Study Sprint Circle',
    summary: 'A fictional sample group.',
    campus_slug: 'bweyogerere',
    interest_slugs: ['reading', 'study-skills'],
  }],
  demo_members: [{
    id: 'fictional-ari-example',
    display_name: 'Ari Example',
    campus_slug: 'bweyogerere',
    interest_slugs: ['reading'],
    group_ids: ['bweyogerere-study-sprint'],
    is_fictional: true,
  }],
};

describe('local Supabase catalogue repository', () => {
  it('reads only the public catalog and fictional sample members', async () => {
    const client = makeClient(catalogRows);
    const repository = new LocalSupabaseBackendRepository(client, new MemoryStorage());

    expect(repository.mode).toBe('local-supabase');
    expect(await repository.getCampuses()).toEqual([{ slug: 'bweyogerere', label: 'Bweyogerere' }]);
    expect(await repository.getInterests()).toEqual([{ slug: 'reading', label: 'Reading' }]);
    expect(await repository.getGroups()).toMatchObject([{
      id: 'bweyogerere-study-sprint',
      campusSlug: 'bweyogerere',
      interestSlugs: ['reading', 'study-skills'],
    }]);
    expect(await repository.getFictionalMembers()).toMatchObject([{
      id: 'fictional-ari-example',
      displayName: 'Ari Example',
      isFictional: true,
    }]);
    expect(client.from).toHaveBeenCalledWith('campuses');
    expect(client.from).toHaveBeenCalledWith('interests');
    expect(client.from).toHaveBeenCalledWith('community_groups');
    expect(client.from).toHaveBeenCalledWith('demo_members');
    expect(client.from).not.toHaveBeenCalledWith('profiles');
    expect(client.from).not.toHaveBeenCalledWith('auth.users');
  });

  it('refuses any database member row not explicitly marked as fictional', async () => {
    const rows = {
      demo_members: [{
        id: 'unknown-row',
        display_name: 'Unknown example',
        campus_slug: 'bweyogerere',
        interest_slugs: ['reading'],
        group_ids: [],
        is_fictional: false,
      }],
    };
    const repository = new LocalSupabaseBackendRepository(makeClient(rows), new MemoryStorage());

    await expect(repository.getFictionalMembers()).rejects.toMatchObject({
      code: 'INVALID_DATA',
      message: expect.stringContaining('non-fictional member'),
    });
  });

  it('maps database failures to a helpful message without leaking provider details', async () => {
    const privateError = new Error('postgres password=do-not-show table private');
    const repository = new LocalSupabaseBackendRepository(makeClient({}, privateError), new MemoryStorage());

    await expect(repository.getCampuses()).rejects.toMatchObject<Partial<BackendFailure>>({
      code: 'BACKEND_UNAVAILABLE',
      message: expect.stringContaining('local catalogue is unavailable'),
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
