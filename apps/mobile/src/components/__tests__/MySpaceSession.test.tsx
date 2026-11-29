import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from 'react-native';

import { AuthProvider, useAuth } from '@/src/auth/AuthProvider';
import { DemoAuthRepository, DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import MySpaceRoute from '../../../app/(tabs)/my-space';

jest.mock('expo-router', () => {
  const router = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
  return { useRouter: () => router };
});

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

describe('My Space session actions', () => {
  it('shows the synthetic profile state and clears the local session on sign out', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoAuthRepository(storage, true);
    const { getByRole, getByTestId, findByText } = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <AuthProvider repository={repository}>
          <AuthStatusLabel />
          <MySpaceRoute />
        </AuthProvider>
      </SafeAreaProvider>,
    );

    expect(await findByText('Synthetic session restored; no database profile was read.')).toBeTruthy();
    expect(getByRole('header', { name: 'My Space' })).toBeTruthy();
    expect(getByRole('button', { name: 'Sign out' })).toBeTruthy();

    await fireEvent.press(getByTestId('sign-out'));
    await waitFor(() => expect(getByRole('text', { name: 'signed-out' })).toBeTruthy());
    expect(await storage.getItem(DEMO_SESSION_KEY)).toBeNull();
  });
});
