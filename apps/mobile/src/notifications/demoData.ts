import type { SafeNotification } from '@/src/notifications/types';

/** Generic synthetic notices only. These strings contain no sender, message, report, or target details. */
export const DEMO_NOTIFICATION_FIXTURES: readonly Omit<SafeNotification, 'isRead'>[] = [
  {
    id: 'demo-notice-community-1',
    kind: 'community',
    title: 'A community update is ready',
    body: 'Open Home to see the latest synthetic campus notice.',
    createdAt: '2026-11-29T10:00:00.000Z',
  },
  {
    id: 'demo-notice-inbox-1',
    kind: 'inbox',
    title: 'Your private inbox is available',
    body: 'Chats in this demo are limited to accepted synthetic connections.',
    createdAt: '2026-11-29T09:45:00.000Z',
  },
  {
    id: 'demo-notice-safety-1',
    kind: 'safety',
    title: 'Your Safety Centre is here',
    body: 'Review your private safety controls whenever you need them.',
    createdAt: '2026-11-28T16:00:00.000Z',
  },
  {
    id: 'demo-notice-milestone-1',
    kind: 'milestone',
    title: 'Small wins stay yours',
    body: 'Personal milestones appear only in your private My Space.',
    createdAt: '2026-11-28T12:00:00.000Z',
  },
];

export const DEMO_NOTIFICATIONS_STORAGE_KEY = 'chapchap.notifications.demo.v1';
