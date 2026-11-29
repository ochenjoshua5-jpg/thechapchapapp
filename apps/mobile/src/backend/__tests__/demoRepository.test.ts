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
  it('serves the requested synthetic campuses, interests, groups, and fictional users without network calls', async () => {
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
      expect((await repository.getGroups()).length).toBeGreaterThan(0);
      const members = await repository.getFictionalMembers();
      expect(members.length).toBeGreaterThan(0);
      expect(members.every((member) => member.isFictional)).toBe(true);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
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
