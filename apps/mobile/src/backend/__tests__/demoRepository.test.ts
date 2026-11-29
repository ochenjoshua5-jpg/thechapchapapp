import { DemoBackendRepository, SELECTED_CAMPUS_KEY } from '@/src/backend/demoRepository';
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

describe('offline deterministic demo backend', () => {
  it('serves safe campus, interest, and community group fixtures without network calls', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoBackendRepository(storage);
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline test guard'));

    try {
      expect(repository.mode).toBe('demo');
      expect((await repository.getCampuses()).map((campus) => campus.label)).toEqual([
        'Bweyogerere',
        'Namugongo',
        'Lugazi',
      ]);
      expect((await repository.getInterests()).length).toBeGreaterThan(0);
      const page = await repository.discoverCommunity(null, null, null);
      expect(page.items.length).toBeGreaterThan(0);
      expect(page.items.every((item) => item.kind === 'group')).toBe(true);
      expect(page.items.some((item) => 'displayName' in item || 'userId' in item)).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('filters by campus and interest before returning the same explicit safe DTO', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const page = await repository.discoverCommunity('namugongo', 'music', null);

    expect(page.items.map((item) => item.id)).toEqual(['namugongo-creative-corner']);
    expect(page.items[0]).toEqual({
      id: 'namugongo-creative-corner',
      kind: 'group',
      campusSlug: 'namugongo',
      title: 'Creative Corner',
      summary: 'Share small art ideas, playlists, and creative prompts.',
      interestSlugs: ['art', 'music'],
    });
    expect(Object.keys(page.items[0] ?? {}).sort()).toEqual([
      'campusSlug', 'id', 'interestSlugs', 'kind', 'summary', 'title',
    ]);
  });

  it('uses stable keyset cursors with no repeated ids across pages', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const firstPage = await repository.discoverCommunity(null, null, null, 2);
    const secondPage = await repository.discoverCommunity(null, null, firstPage.nextCursor, 2);
    const thirdPage = await repository.discoverCommunity(null, null, secondPage.nextCursor, 2);
    const allItems = [...firstPage.items, ...secondPage.items, ...thirdPage.items];
    const ids = allItems.map((item) => item.id);
    const titles = allItems.map((item) => item.title);

    expect(firstPage.items.map((item) => item.title)).toEqual(['Board Game Break', 'Code & Create']);
    expect(secondPage.items.map((item) => item.title)).toEqual(['Creative Corner', 'Green Steps Club']);
    expect(thirdPage.items.map((item) => item.title)).toEqual(['Study Sprint Circle', 'Weekend Football']);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...titles].sort((left, right) => left.toLowerCase() < right.toLowerCase() ? -1 : 1)).toEqual(titles);
    expect(firstPage.nextCursor).not.toBeNull();
    expect(secondPage.nextCursor).not.toBeNull();
    expect(thirdPage.nextCursor).toBeNull();
  });

  it('rejects a cursor reused with different campus or interest filters', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const firstPage = await repository.discoverCommunity(null, null, null, 1);

    await expect(repository.discoverCommunity('lugazi', null, firstPage.nextCursor, 1)).rejects.toMatchObject({
      code: 'INVALID_CURSOR',
    });
    await expect(repository.discoverCommunity(null, 'music', 'not-a-cursor', 1)).rejects.toMatchObject({
      code: 'INVALID_CURSOR',
    });
  });

  it('persists only the selected campus locally and resumes it in a new repository', async () => {
    const storage = new MemoryStorage();
    const firstRun = new DemoBackendRepository(storage);

    await firstRun.setSelectedCampus('namugongo');
    expect(await storage.getItem(SELECTED_CAMPUS_KEY)).toBe('namugongo');

    const nextRun = new DemoBackendRepository(storage);
    expect(await nextRun.getSelectedCampus()).toBe('namugongo');
    await nextRun.setSelectedCampus(null);
    expect(await firstRun.getSelectedCampus()).toBeNull();
  });

  it('clears an invalid persisted campus instead of trusting arbitrary local values', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(SELECTED_CAMPUS_KEY, 'not-a-campus');
    const repository = new DemoBackendRepository(storage);

    expect(await repository.getSelectedCampus()).toBeNull();
    expect(await storage.getItem(SELECTED_CAMPUS_KEY)).toBeNull();
  });
});
