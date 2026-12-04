import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ProfileOverviewScreen } from '@/src/components/profile/ProfileOverviewScreen';
import type { MyProfile, ProfileRepository } from '@/src/profile/types';

const profile: MyProfile = {
  displayName: 'Ayo',
  campusSlug: 'bweyogerere',
  pronouns: 'they-them',
  bio: 'I enjoy music and reading.',
  interestSlugs: ['music', 'reading'],
  profileVisibility: 'restricted',
  showCampus: false,
  showInterests: false,
  inAppNotifications: { campusUpdates: false, profileTips: false },
  privateBadges: [],
} as unknown as MyProfile;

const repository = { getMyProfile: jest.fn(async () => profile) } as unknown as ProfileRepository;

async function renderOverview(props: Partial<React.ComponentProps<typeof ProfileOverviewScreen>>) {
  return await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <ProfileOverviewScreen
        hasSession
        isDemoSession={false}
        onEdit={jest.fn()}
        onNotifications={jest.fn()}
        onSettings={jest.fn()}
        onSignOut={jest.fn()}
        repository={repository}
        unreadNotificationCount={0}
        {...props}
      />
    </SafeAreaProvider>,
  );
}

describe('ProfileOverviewScreen notices for real accounts', () => {
  it('shows the unread count for a real account whose notices are enabled', async () => {
    const { findByLabelText, findByText, findByTestId } = await renderOverview({ noticesEnabled: true, unreadNotificationCount: 3 });

    expect(await findByLabelText('3 unread private notices')).toBeTruthy();
    expect(await findByText('Private in-app notices for your account.')).toBeTruthy();
    expect((await findByTestId('private-notifications-entry')).props.accessibilityLabel).toBe("What's new, 3 unread");
  });

  it('keeps the badge hidden for a real account without an enabled notices repository', async () => {
    const { findByText, queryByLabelText } = await renderOverview({ noticesEnabled: false, unreadNotificationCount: 3 });

    expect(await findByText('In-app notices are not available for this account yet.')).toBeTruthy();
    expect(queryByLabelText('3 unread private notices')).toBeNull();
  });
});
