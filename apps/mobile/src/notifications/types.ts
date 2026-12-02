export type NotificationKind = 'community' | 'inbox' | 'safety' | 'milestone';

/** Allow-listed in-app copy only: deliberately no actor, message, report, or target identifiers. */
export type SafeNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  targetRoute?: 'mukwanos' | 'feed' | 'safety';
};

export type NotificationsRepositoryMode = 'demo' | 'supabase' | 'disabled';

export type NotificationsRepository = {
  readonly mode: NotificationsRepositoryMode;
  listNotifications(): Promise<SafeNotification[]>;
  markRead(notificationId: string): Promise<SafeNotification[]>;
  markAllRead(): Promise<SafeNotification[]>;
};
