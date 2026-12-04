import type { ReactElement } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/src/auth/AuthProvider';
import { AuthFailure, type AuthRepository } from '@/src/auth/types';
import { NewPasswordScreen } from '@/src/components/auth/NewPasswordScreen';

function renderWithAuth(ui: ReactElement, repository: AuthRepository) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <AuthProvider repository={repository}>{ui}</AuthProvider>
    </SafeAreaProvider>,
  );
}

function makeRepository(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    mode: 'supabase',
    demoLoginAvailable: false,
    canSignUp: true,
    configurationNotice: null,
    getSession: async () => null,
    subscribe: () => () => undefined,
    signInWithEmail: async () => { throw new AuthFailure('INVALID_CREDENTIALS', 'no'); },
    signUpWithEmail: async () => ({ status: 'confirmation-required' }),
    signInWithDemo: async () => ({ userId: 'demo', isDemo: true }),
    signOut: async () => undefined,
    getMyProfile: async () => ({ userId: 'user' }),
    handleAppState: () => undefined,
    ...overrides,
  } as AuthRepository;
}

describe('set new password screen', () => {
  it('rejects a short password before calling the backend', async () => {
    const updatePassword = jest.fn();
    const { getByLabelText, getByRole, findByText } = await renderWithAuth(
      <NewPasswordScreen />, makeRepository({ updatePassword }),
    );
    await fireEvent.changeText(getByLabelText('New password'), 'short');
    await fireEvent.changeText(getByLabelText('Confirm new password'), 'short');
    await fireEvent.press(getByRole('button', { name: 'Save new password' }));
    expect(await findByText('Choose a password with at least 8 characters.')).toBeTruthy();
    expect(updatePassword).not.toHaveBeenCalled();
  });

  it('rejects mismatched passwords', async () => {
    const updatePassword = jest.fn();
    const { getByLabelText, getByRole, findByText } = await renderWithAuth(
      <NewPasswordScreen />, makeRepository({ updatePassword }),
    );
    await fireEvent.changeText(getByLabelText('New password'), 'long-enough-one');
    await fireEvent.changeText(getByLabelText('Confirm new password'), 'long-enough-two');
    await fireEvent.press(getByRole('button', { name: 'Save new password' }));
    expect(await findByText('Those passwords do not match.')).toBeTruthy();
    expect(updatePassword).not.toHaveBeenCalled();
  });

  it('saves a valid new password', async () => {
    const updatePassword = jest.fn().mockResolvedValue(undefined);
    const { getByLabelText, getByRole } = await renderWithAuth(
      <NewPasswordScreen />, makeRepository({ updatePassword }),
    );
    await fireEvent.changeText(getByLabelText('New password'), 'long-enough-pass');
    await fireEvent.changeText(getByLabelText('Confirm new password'), 'long-enough-pass');
    await fireEvent.press(getByRole('button', { name: 'Save new password' }));
    await waitFor(() => expect(updatePassword).toHaveBeenCalledWith('long-enough-pass'));
  });
});
