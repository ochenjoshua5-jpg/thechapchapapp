import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoNotificationsRepository } from '@/src/notifications/demoRepository';
import { DEMO_NOTIFICATION_FIXTURES, DEMO_NOTIFICATIONS_STORAGE_KEY } from '@/src/notifications/demoData';

const SAFE_KEYS = ['body', 'createdAt', 'id', 'isRead', 'kind', 'title'];

class MemoryStorage implements KeyValueStorage {
  readonly values = new Map<string, string>();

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

describe('synthetic in-app notifications', () => {
  it('requires the exact local demo session', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoNotificationsRepository(storage);

    await expect(repository.listNotifications()).rejects.toMatchObject({
      name: 'NotificationFailure',
      code: 'NOT_AUTHENTICATED',
    });
    await storage.setItem(DEMO_SESSION_KEY, 'another-user');
    await expect(repository.listNotifications()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });

  it('returns generic allow-listed payloads without sender, message, report, or target details', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    const repository = new DemoNotificationsRepository(storage);

    const notifications = await repository.listNotifications();

    expect(notifications).toHaveLength(DEMO_NOTIFICATION_FIXTURES.length);
    notifications.forEach((notification) => {
      expect(Object.keys(notification).sort()).toEqual(SAFE_KEYS);
      expect(notification).toMatchObject({ isRead: false });
    });
    expect(JSON.stringify(notifications)).not.toMatch(/senderUserId|messageId|reportId|targetId|report details|message text/i);
    expect(storage.values.has(DEMO_NOTIFICATIONS_STORAGE_KEY)).toBe(false);
  });

  it('stores only read fixture IDs and makes mark-read operations idempotent', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    const repository = new DemoNotificationsRepository(storage);
    const fixtureId = DEMO_NOTIFICATION_FIXTURES[0]!.id;

    const first = await repository.markRead(fixtureId);
    const second = await repository.markRead(fixtureId);
    const stored = JSON.parse(storage.values.get(DEMO_NOTIFICATIONS_STORAGE_KEY) ?? 'null') as Record<string, unknown>;

    expect(first.find((item) => item.id === fixtureId)?.isRead).toBe(true);
    expect(second.find((item) => item.id === fixtureId)?.isRead).toBe(true);
    expect(Object.keys(stored).sort()).toEqual(['readIds', 'version']);
    expect(stored.readIds).toEqual([fixtureId]);
  });

  it('marks all fixture notices read without storing payloads and rejects arbitrary IDs', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    const repository = new DemoNotificationsRepository(storage);

    const allRead = await repository.markAllRead();
    const stored = JSON.parse(storage.values.get(DEMO_NOTIFICATIONS_STORAGE_KEY) ?? 'null') as Record<string, unknown>;

    expect(allRead.every((item) => item.isRead)).toBe(true);
    expect((stored.readIds as string[]).sort()).toEqual(DEMO_NOTIFICATION_FIXTURES.map((item) => item.id).sort());
    expect(JSON.stringify(stored)).not.toMatch(/body|title|sender|message|report|target/i);
    await expect(repository.markRead('not-a-fixture')).rejects.toMatchObject({
      name: 'NotificationFailure',
      code: 'INVALID_INPUT',
    });
  });

});
