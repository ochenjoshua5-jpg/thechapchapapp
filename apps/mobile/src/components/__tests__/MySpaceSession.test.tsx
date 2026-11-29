import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from 'react-native';

import { AuthProvider, useAuth } from '@/src/auth/AuthProvider';
import { DemoAuthRepository, DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoOnboardingRepository } from '@/src/onboarding/demoRepository';
import { DemoProfileRepository } from '@/src/profile/demoRepository';
import { ProfileOverviewScreen } from '@/src/components/profile/ProfileOverviewScreen';
import type { ProfileRepository } from '@/src/profile/types';

class MemoryStorage implements KeyValueStorage {
  private values = new Map<string, string>([[DEMO_SESSION_KEY, DEMO_USER_ID]]);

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

function AuthStatusLabel() {
  const { status } = useAuth();
  return <Text>{status}</Text>;
}

function ProfileWithSession({ repository }: { repository: ProfileRepository }) {
  const { mode, session, signOut } = useAuth();
  return (
    <>
      <AuthStatusLabel />
      <ProfileOverviewScreen
        hasSession={Boolean(session)}
        isDemoSession={session?.isDemo === true}
        mode={mode}
        onEdit={() => undefined}
        onNotifications={() => undefined}
        onSettings={() => undefined}
        onSignOut={() => void signOut()}
        repository={repository}
        unreadNotificationCount={0}
      />
    </>
  );
}

describe('My Space session actions', () => {
  it('shows the private synthetic profile and clears the local session on sign out', async () => {
    const storage = new MemoryStorage();
    const authRepository = new DemoAuthRepository(storage, true);
    const onboardingRepository = new DemoOnboardingRepository(storage);
    const profileRepository = new DemoProfileRepository(storage, onboardingRepository);
    const { getByRole, findByText } = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <AuthProvider repository={authRepository}>
          <ProfileWithSession repository={profileRepository} />
        </AuthProvider>
      </SafeAreaProvider>,
    );

    expect(await findByText('Only you')).toBeTruthy();
    expect(getByRole('header', { name: 'My Space' })).toBeTruthy();
    expect(getByRole('button', { name: 'Sign out' })).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(getByRole('text', { name: 'signed-out' })).toBeTruthy());
    expect(await storage.getItem(DEMO_SESSION_KEY)).toBeNull();
  });
});
