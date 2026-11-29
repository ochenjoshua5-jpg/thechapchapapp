import { disabledNotificationsFailure } from '@/src/notifications/errors';
import type { NotificationsRepository, SafeNotification } from '@/src/notifications/types';

/** No user or remote notifications are enabled outside the local synthetic demo. */
export class DisabledNotificationsRepository implements NotificationsRepository {
  readonly mode = 'disabled' as const;

  async listNotifications(): Promise<SafeNotification[]> {
    throw disabledNotificationsFailure();
  }

  async markRead(_notificationId: string): Promise<SafeNotification[]> {
    throw disabledNotificationsFailure();
  }

  async markAllRead(): Promise<SafeNotification[]> {
    throw disabledNotificationsFailure();
  }
}
