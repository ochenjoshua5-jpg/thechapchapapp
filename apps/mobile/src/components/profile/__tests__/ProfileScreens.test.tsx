import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DeleteAccountScreen } from '@/src/components/profile/DeleteAccountScreen';
import { EditProfileScreen } from '@/src/components/profile/EditProfileScreen';
import { ProfileOverviewScreen } from '@/src/components/profile/ProfileOverviewScreen';
import { SettingsScreen } from '@/src/components/profile/SettingsScreen';
import type { MyProfile, ProfileRepository, ProfileUpdate } from '@/src/profile/types';

const profile: MyProfile = {
  displayName: 'Ayo Demo',
  campusSlug: 'bweyogerere',
  pronouns: 'they-them',
  bio: 'A synthetic profile for local testing.',
  interestSlugs: ['music', 'reading'],
  profileVisibility: 'restricted',
  showCampus: false,
  showInterests: false,
  inAppNotifications: { campusUpdates: false, profileTips: false },
  privateBadges: [
    { key: 'your-story', title: 'Your story', description: 'You added a little about yourself.' },
    { key: 'curious-mind', title: 'Curious mind', description: 'You picked interests that feel like you.' },
  ],
};

function makeRepository(initial: MyProfile = profile) {
  let current = initial;
  const getMyProfile = jest.fn(async () => current);
  const updateMyProfile = jest.fn(async (fields: ProfileUpdate) => {
    current = {
      ...current,
      ...fields,
      interestSlugs: fields.interestSlugs ? [...fields.interestSlugs] : [...current.interestSlugs],
      inAppNotifications: { ...current.inAppNotifications, ...fields.inAppNotifications },
      privateBadges: fields.bio ? [profile.privateBadges[0]!] : current.privateBadges,
    };
    return current;
  });
  const deleteMyAccount = jest.fn(async () => undefined);
  const repository: ProfileRepository = {
    mode: 'demo',
    configurationNotice: null,
    getMyProfile,
    updateMyProfile,
    deleteMyAccount,
  };
  return { repository, getMyProfile, updateMyProfile, deleteMyAccount };
}

function renderSafe(children: React.ReactElement) {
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

describe('profile and settings screens', () => {
  it('shows the owner-only profile and private non-competitive milestones without public counters', async () => {
    const { repository } = makeRepository();
    const { findByRole, findByText, queryByText } = await renderSafe(
      <ProfileOverviewScreen
        hasSession
        isDemoSession
        mode="demo"
        onEdit={jest.fn()}
        onNotifications={jest.fn()}
        onSettings={jest.fn()}
        onSignOut={jest.fn()}
        unreadNotificationCount={2}
        repository={repository}
      />,
    );

    expect(await findByRole('header', { name: 'My Space' })).toBeTruthy();
    expect(await findByText('Ayo Demo')).toBeTruthy();
    expect(await findByText('Your story')).toBeTruthy();
    expect(await findByText('Curious mind')).toBeTruthy();
    expect(await findByText(/no points, ranks, or comparisons/i)).toBeTruthy();
    expect(await findByRole('button', { name: "What's new, 2 unread" })).toBeTruthy();
    expect(queryByText(/profile visitors|online now|share my profile/i)).toBeNull();
  });

  it('saves only editable profile fields from Edit Profile', async () => {
    const { repository, updateMyProfile } = makeRepository();
    const { getByLabelText, getByTestId, findByText } = await renderSafe(
      <EditProfileScreen hasSession mode="demo" onBack={jest.fn()} repository={repository} />,
    );

    const displayName = await waitFor(() => getByLabelText('Display name'));
    await fireEvent.changeText(displayName, 'Ayo M.');
    await fireEvent.press(getByTestId('save-profile'));

    await waitFor(() => expect(updateMyProfile).toHaveBeenCalledWith(expect.objectContaining({
      displayName: 'Ayo M.',
      campusSlug: 'bweyogerere',
      pronouns: 'they-them',
      bio: 'A synthetic profile for local testing.',
      interestSlugs: ['music', 'reading'],
    })));
    expect(await findByText('Your space is updated.')).toBeTruthy();
    expect(JSON.stringify(updateMyProfile.mock.calls[0])).not.toMatch(/user.?id|email|verified|role|age/i);
  });

  it('keeps in-app preferences separate and does not add presence or visitor-tracking switches', async () => {
    const { repository, updateMyProfile } = makeRepository();
    const onSafetyCentre = jest.fn();
    const onNotifications = jest.fn();
    const { findByRole, queryByRole, findByText, getByRole } = await renderSafe(
      <SettingsScreen
        hasSession
        mode="demo"
        onBack={jest.fn()}
        onDeleteAccount={jest.fn()}
        onEditProfile={jest.fn()}
        onNotifications={onNotifications}
        onSafetyCentre={onSafetyCentre}
        repository={repository}
      />,
    );

    const campusSwitch = await findByRole('switch', { name: 'Campus updates' });
    await fireEvent.press(campusSwitch);
    await waitFor(() => expect(updateMyProfile).toHaveBeenCalledWith({ inAppNotifications: { campusUpdates: true } }));
    expect(await findByText(/no push, SMS, or email notification service is installed/i)).toBeTruthy();
    expect(await findByText(/online presence and profile-view tracking are not part of this app/i)).toBeTruthy();
    expect(queryByRole('switch', { name: /online|visitor|profile view/i })).toBeNull();
    await fireEvent.press(getByRole('button', { name: /Safety Centre/ }));
    expect(onSafetyCentre).toHaveBeenCalledTimes(1);
    await fireEvent.press(getByRole('button', { name: /What’s new/ }));
    expect(onNotifications).toHaveBeenCalledTimes(1);
  });

  it('does not claim related content and safety records are fully deleted for local accounts', async () => {
    const { repository } = makeRepository();
    const { findByText } = await renderSafe(
      <DeleteAccountScreen mode="local-supabase" onBack={jest.fn()} onDeleted={jest.fn()} repository={repository} />,
    );
    expect(await findByText(/handling of related content, safety records and backups has not been fully reviewed or tested/i)).toBeTruthy();
    expect(await findByText(/posts and safety records exist in the prototype/i)).toBeTruthy();
  });

  it('requires both exact typed confirmation and acknowledgement before local deletion', async () => {
    const { repository, deleteMyAccount } = makeRepository();
    const onDeleted = jest.fn();
    const { getByLabelText, getByRole, getByTestId, findByText } = await renderSafe(
      <DeleteAccountScreen mode="demo" onBack={jest.fn()} onDeleted={onDeleted} repository={repository} />,
    );

    const deleteButton = getByTestId('confirm-delete-account');
    const confirmationInput = getByLabelText('Type DELETE to confirm');
    expect(deleteButton).toBeDisabled();
    await fireEvent.changeText(confirmationInput, 'delete');
    expect(deleteButton).toBeDisabled();
    await fireEvent.changeText(confirmationInput, 'DELETE');
    expect(deleteButton).toBeDisabled();
    await fireEvent.press(getByRole('checkbox', { name: 'I understand this action is permanent and cannot be undone' }));
    expect(deleteButton).toBeEnabled();
    await fireEvent.press(deleteButton);

    await waitFor(() => expect(deleteMyAccount).toHaveBeenCalledTimes(1));
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(await findByText(/safety-evidence retention exception is implemented or approved/i)).toBeTruthy();
  });
});
