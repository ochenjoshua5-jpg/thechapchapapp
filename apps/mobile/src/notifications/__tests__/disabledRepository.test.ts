import { DisabledNotificationsRepository } from '@/src/notifications/disabledRepository';
import { NotificationFailure } from '@/src/notifications/errors';

describe('disabled notifications repository', () => {
  it('fails closed without returning or storing real-account notifications', async () => {
    const repository = new DisabledNotificationsRepository();
    const results = await Promise.allSettled([
      repository.listNotifications(),
      repository.markRead('demo-notice-community-1'),
      repository.markAllRead(),
    ]);

    expect(repository.mode).toBe('disabled');
    results.forEach((result) => {
      expect(result.status).toBe('rejected');
      if (result.status === 'rejected') {
        expect(result.reason).toBeInstanceOf(NotificationFailure);
        expect(result.reason.code).toBe('DISABLED');
      }
    });
  });
});
