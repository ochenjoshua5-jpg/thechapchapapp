import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DEMO_NOTIFICATION_FIXTURES, DEMO_NOTIFICATIONS_STORAGE_KEY } from '@/src/notifications/demoData';
import { NotificationFailure, unavailableNotificationsFailure } from '@/src/notifications/errors';
import type { NotificationsRepository, SafeNotification } from '@/src/notifications/types';

const fixtureIds = new Set(DEMO_NOTIFICATION_FIXTURES.map((item) => item.id));
const operationQueues = new WeakMap<KeyValueStorage, Promise<void>>();

type DemoNotificationState = {
  version: 1;
  readIds: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseState(value: unknown): DemoNotificationState | null {
  if (!isRecord(value)
    || Object.keys(value).some((key) => key !== 'version' && key !== 'readIds')
    || value.version !== 1
    || !Array.isArray(value.readIds)
    || !value.readIds.every((id) => typeof id === 'string' && fixtureIds.has(id))
    || new Set(value.readIds).size !== value.readIds.length) {
    return null;
  }
  return { version: 1, readIds: value.readIds as string[] };
}

async function requireDemoSession(storage: KeyValueStorage): Promise<void> {
  try {
    if (await storage.getItem(DEMO_SESSION_KEY) !== DEMO_USER_ID) {
      throw new NotificationFailure('NOT_AUTHENTICATED', 'Sign in to the synthetic demo account to open local notices.');
    }
  } catch (error) {
    if (error instanceof NotificationFailure) throw error;
    throw unavailableNotificationsFailure();
  }
}

async function readState(storage: KeyValueStorage): Promise<DemoNotificationState> {
  let raw: string | null;
  try {
    raw = await storage.getItem(DEMO_NOTIFICATIONS_STORAGE_KEY);
  } catch {
    throw unavailableNotificationsFailure();
  }
  if (raw === null) return { version: 1, readIds: [] };
  try {
    const parsed = parseState(JSON.parse(raw) as unknown);
    if (!parsed) {
      throw new NotificationFailure('INVALID_DATA', 'The local notification view could not be opened safely.');
    }
    return parsed;
  } catch (error) {
    if (error instanceof NotificationFailure) throw error;
    throw new NotificationFailure('INVALID_DATA', 'The local notification view could not be opened safely.');
  }
}

async function persistState(storage: KeyValueStorage, state: DemoNotificationState): Promise<void> {
  try {
    await storage.setItem(DEMO_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    throw unavailableNotificationsFailure();
  }
}

function projectNotifications(state: DemoNotificationState): SafeNotification[] {
  return DEMO_NOTIFICATION_FIXTURES.map((fixture) => ({
    ...fixture,
    isRead: state.readIds.includes(fixture.id),
  })).sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

/** The demo feed is on-device copy only; it has no push, remote delivery, or sensitive payload fields. */
export class DemoNotificationsRepository implements NotificationsRepository {
  readonly mode = 'demo' as const;

  constructor(private readonly storage: KeyValueStorage) {}

  async listNotifications(): Promise<SafeNotification[]> {
    return this.runExclusive(async () => {
      await requireDemoSession(this.storage);
      return projectNotifications(await readState(this.storage));
    });
  }

  async markRead(notificationId: string): Promise<SafeNotification[]> {
    if (typeof notificationId !== 'string' || !fixtureIds.has(notificationId)) {
      throw new NotificationFailure('INVALID_INPUT', 'That in-app notice is not available.');
    }
    return this.runExclusive(async () => {
      await requireDemoSession(this.storage);
      const state = await readState(this.storage);
      if (!state.readIds.includes(notificationId)) {
        state.readIds.push(notificationId);
        await persistState(this.storage, state);
      }
      return projectNotifications(state);
    });
  }

  async markAllRead(): Promise<SafeNotification[]> {
    return this.runExclusive(async () => {
      await requireDemoSession(this.storage);
      const state = await readState(this.storage);
      if (state.readIds.length !== fixtureIds.size) {
        state.readIds = [...fixtureIds];
        await persistState(this.storage, state);
      }
      return projectNotifications(state);
    });
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = operationQueues.get(this.storage) ?? Promise.resolve();
    const result = previous.then(operation);
    operationQueues.set(this.storage, result.then(() => undefined, () => undefined));
    return result;
  }
}
