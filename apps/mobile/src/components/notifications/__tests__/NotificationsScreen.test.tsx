import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { NotificationsRepository, SafeNotification } from '@/src/notifications/types';
import { DEMO_NOTIFICATION_FIXTURES } from '@/src/notifications/demoData';
import { NotificationsScreen } from '@/src/components/notifications/NotificationsScreen';

async function renderSafe(children: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      {children}
    </SafeAreaProvider>,
  );
}

function makeMockRepository(mode: NotificationsRepository['mode'], initial: SafeNotification[]): jest.Mocked<NotificationsRepository> {
  let notifications = structuredClone(initial);
  const listNotifications = jest.fn(async () => structuredClone(notifications));
  const markRead = jest.fn(async (notificationId: string) => {
    notifications = notifications.map((item) => item.id === notificationId ? { ...item, isRead: true } : item);
    return structuredClone(notifications);
  });
  const markAllRead = jest.fn(async () => {
    notifications = notifications.map((item) => ({ ...item, isRead: true }));
    return structuredClone(notifications);
  });

  return { mode, listNotifications, markRead, markAllRead };
}

const demoNotifications: SafeNotification[] = DEMO_NOTIFICATION_FIXTURES.map((item, index) => ({
  ...item,
  isRead: index > 0,
}));

describe('private in-app notification screen', () => {
  it('shows generic on-device notices, private unread state, and read actions in demo mode', async () => {
    const repository = makeMockRepository('demo', demoNotifications);
    const onBack = jest.fn();
    const { findByRole, findByText, findByTestId, queryByRole } = await renderSafe(
      <NotificationsScreen isDemoSession mode="demo" onBack={onBack} repository={repository} />,
    );

    expect(await findByRole('header', { name: 'What’s new' })).toBeTruthy();
    expect(await findByText('A community update is ready')).toBeTruthy();
    expect(await findByRole('button', { name: 'Mark all read' })).toBeTruthy();
    expect(JSON.stringify(repository.listNotifications.mock.results)).not.toMatch(/senderUserId|reportId|targetId/i);

    await fireEvent.press(await findByTestId(`notice-${demoNotifications[0]!.id}`));
    await waitFor(() => expect(repository.markRead).toHaveBeenCalledWith(demoNotifications[0]!.id));
    await waitFor(() => expect(queryByRole('button', { name: 'Mark all read' })).toBeNull());
    expect(repository.markAllRead).not.toHaveBeenCalled();
  });

  it('opens a live notification after marking it read', async () => {
    const notice = { ...demoNotifications[0]!, targetRoute: 'mukwanos' as const };
    const repository = makeMockRepository('supabase', [notice]);
    const onOpenNotification = jest.fn();
    const view = await renderSafe(<NotificationsScreen isDemoSession={false} mode="supabase" onBack={jest.fn()} onOpenNotification={onOpenNotification} repository={repository} />);
    await fireEvent.press(await view.findByTestId(`notice-${notice.id}`));
    await waitFor(() => expect(onOpenNotification).toHaveBeenCalledWith(notice));
    expect(repository.markRead).toHaveBeenCalledWith(notice.id);
  });

  it('keeps real-account notices closed and does not call the disabled notification adapter', async () => {
    const repository = makeMockRepository('disabled', []);
    const { findByRole, findByText } = await renderSafe(
      <NotificationsScreen isDemoSession={false} mode="local-supabase" onBack={jest.fn()} repository={repository} />,
    );

    expect(await findByRole('header', { name: 'What’s new' })).toBeTruthy();
    expect(await findByText('In-app notices unavailable')).toBeTruthy();
    expect(repository.listNotifications).not.toHaveBeenCalled();
    expect(repository.markRead).not.toHaveBeenCalled();
    expect(repository.markAllRead).not.toHaveBeenCalled();
  });
});
