import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoBackendRepository } from '@/src/backend/demoRepository';
import { DemoConnectionsRepository } from '@/src/connections/demoRepository';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import { DemoUgcRepository } from '@/src/ugc/demoRepository';
import { DEMO_SAFETY_PEOPLE } from '@/src/safety/demoData';
import { DemoSafetyRepository, DEMO_SAFETY_STORAGE_KEY } from '@/src/safety/demoRepository';

class MemoryStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();
  async getItem(key: string) { return this.values.get(key) ?? null; }
  async setItem(key: string, value: string) { this.values.set(key, value); }
  async removeItem(key: string) { this.values.delete(key); }
}

describe('demo Safety Centre repository', () => {
  it('rejects report controls before trimming and does not persist a report', async () => {
    const storage = new MemoryStorage();
    const safety = new DemoSafetyRepository(storage);
    for (const details of ['\nleading', 'inside\ttext', 'trailing\r', 'a\u007fb', 'a\u0085b']) {
      await expect(safety.createReport({
        target: { type: 'profile', id: DEMO_SAFETY_PEOPLE[0].userId, label: 'person' },
        category: 'other', details, blockSubject: false,
      })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    }
    expect(await storage.getItem(DEMO_SAFETY_STORAGE_KEY)).toBeNull();
  });

  it('keeps own report status private and does not return report evidence in the Safety Centre projection', async () => {
    const storage = new MemoryStorage();
    const safety = new DemoSafetyRepository(storage);
    const result = await safety.createReport({
      target: {
        type: 'post',
        id: '00000000-0000-4000-8000-000000000201',
        label: 'this campus post',
      },
      category: 'harassment',
      details: 'Private evidence is kept out of the status list.',
      blockSubject: true,
    });

    expect(result).toMatchObject({ status: 'open', blocked: true });
    const snapshot = await safety.getMySafetyCentre();
    expect(snapshot.reports).toEqual([expect.objectContaining({ reportId: result.reportId, status: 'open' })]);
    expect(JSON.stringify(snapshot)).not.toContain('Private evidence');
    expect(JSON.stringify(snapshot)).not.toContain('targetId');
    expect(JSON.stringify(snapshot)).not.toContain('reporterUserId');
    expect(await storage.getItem(DEMO_SAFETY_STORAGE_KEY)).toContain('Private evidence');
  });

  it('propagates a person block to Discover, Feed, and Connections, not only the currently opened card', async () => {
    const storage = new MemoryStorage();
    const safety = new DemoSafetyRepository(storage);
    const person = DEMO_SAFETY_PEOPLE[0];
    await safety.blockTarget({ type: 'profile', id: person.userId, label: person.displayName });

    const [feed, groups, connections] = await Promise.all([
      new DemoUgcRepository(storage).getCampusFeed(),
      new DemoBackendRepository(storage).discoverCommunity(null, null, null),
      new DemoConnectionsRepository(storage).getConnections(),
    ]);

    expect(feed.items.map((post) => post.id)).not.toContain('00000000-0000-4000-8000-000000000201');
    // All demo groups are platform-curated fixtures, so they have no blockable person owner.
    expect(groups.items.map((group) => group.id)).toContain('bweyogerere-study-sprint');
    expect([
      ...connections.accepted,
      ...connections.incoming,
      ...connections.outgoing,
      ...connections.candidates,
    ].map((entry) => entry.userId)).not.toContain(person.userId);
    expect((await safety.getMySafetyCentre()).blockedUsers.map((blocked) => blocked.userId)).toContain(person.userId);
  });

  it('clears an existing community relationship when unblocking so it cannot reappear', async () => {
    const storage = new MemoryStorage();
    const safety = new DemoSafetyRepository(storage);
    const connections = new DemoConnectionsRepository(storage);
    const person = DEMO_SAFETY_PEOPLE[0];

    await connections.acceptRequest({
      requestId: '00000000-0000-4000-8000-000000800000',
      idempotencyKey: createIdempotencyKey(),
    });
    expect((await connections.getConnections()).accepted.map((entry) => entry.userId)).toContain(person.userId);

    await safety.blockTarget({ type: 'profile', id: person.userId, label: person.displayName });
    expect((await connections.getConnections()).accepted.map((entry) => entry.userId)).not.toContain(person.userId);
    expect((await connections.getConnections()).incoming.map((entry) => entry.userId)).not.toContain(person.userId);

    await safety.unblockUser(person.userId);
    expect((await connections.getConnections()).accepted.map((entry) => entry.userId)).not.toContain(person.userId);
    expect((await connections.getConnections()).incoming.map((entry) => entry.userId)).not.toContain(person.userId);
  });

  it('does not reveal a blockable creator for platform-curated groups', async () => {
    const safety = new DemoSafetyRepository(new MemoryStorage());
    await expect(safety.getTargetCapabilities({
      type: 'group',
      id: 'bweyogerere-weekend-football',
      label: 'this group',
    })).resolves.toEqual({ canBlock: false });
  });
});
