import type { SupabaseClient } from '@supabase/supabase-js';

import { NotificationFailure } from '@/src/notifications/errors';
import type { NotificationKind, NotificationsRepository, SafeNotification } from '@/src/notifications/types';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const kinds: Record<string, NotificationKind> = {
  mukwano_request: 'community', mukwano_accepted: 'community', post_reply: 'inbox', safety_update: 'safety',
};
const routes = ['mukwanos', 'feed', 'safety'] as const;

function parseRow(value: unknown): SafeNotification {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidData();
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || !uuid.test(row.id)
    || typeof row.kind !== 'string' || !Object.hasOwn(kinds, row.kind)
    || typeof row.title !== 'string' || !row.title.trim() || row.title.length > 100
    || typeof row.body !== 'string' || !row.body.trim() || row.body.length > 300
    || typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at))
    || typeof row.is_read !== 'boolean' || typeof row.target_route !== 'string'
    || !routes.includes(row.target_route as typeof routes[number])) throw invalidData();
  return { id: row.id, kind: kinds[row.kind]!, title: row.title, body: row.body,
    createdAt: row.created_at, isRead: row.is_read, targetRoute: row.target_route as typeof routes[number] };
}
function invalidData() {
  return new NotificationFailure('INVALID_DATA', 'The notification service returned unexpected data.');
}

export class LocalSupabaseNotificationsRepository implements NotificationsRepository {
  readonly mode = 'supabase' as const;
  constructor(private readonly client: SupabaseClient) {}

  async listNotifications(): Promise<SafeNotification[]> {
    const { data, error } = await this.client.rpc('list_my_notifications');
    if (error) throw new NotificationFailure('UNAVAILABLE', 'Notifications could not be loaded. Try again.', true);
    if (!Array.isArray(data) || data.length > 100) throw invalidData();
    return data.map(parseRow);
  }
  async markRead(notificationId: string): Promise<SafeNotification[]> {
    if (!uuid.test(notificationId)) throw new NotificationFailure('INVALID_INPUT', 'Invalid notification.');
    const { error } = await this.client.rpc('mark_notification_read', { p_notification_id: notificationId });
    if (error) throw new NotificationFailure('UNAVAILABLE', 'Notification could not be updated. Try again.', true);
    return this.listNotifications();
  }
  async markAllRead(): Promise<SafeNotification[]> {
    const { error } = await this.client.rpc('mark_all_notifications_read');
    if (error) throw new NotificationFailure('UNAVAILABLE', 'Notifications could not be updated. Try again.', true);
    return this.listNotifications();
  }
}
