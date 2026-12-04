import type { ReactElement } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/src/auth/AuthProvider';
import { AuthFailure, type AuthRepository } from '@/src/auth/types';
import { AuthMethodPicker } from '@/src/components/auth/AuthMethodPicker';
import { EmailAuthScreen } from '@/src/components/auth/EmailAuthScreen';

jest.mock('expo-router', () => {
  const router = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
  return { useRouter: () => router };
});

function makeRepository(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    mode: 'local-supabase',
    demoLoginAvailable: false,
    canSignUp: false,
    configurationNotice: 'New account creation is gated.',
    getSession: async () => null,
    subscribe: () => () => undefined,
    signInWithEmail: async () => {
      throw new AuthFailure('INVALID_CREDENTIALS', "That email and password don't match. Check them and try again.");
    },
    signUpWithEmail: async () => ({ status: 'confirmation-required' }),
    signInWithDemo: async () => ({ userId: 'demo', isDemo: true }),
    signOut: async () => undefined,
    getMyProfile: async () => ({ userId: 'local-test-user' }),
    handleAppState: () => undefined,
    ...overrides,
  };
}

async function renderWithAuth(ui: ReactElement, repository: AuthRepository) {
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

describe('auth/onboarding screens', () => {
  it('shows a non-sensitive credential error accessibly', async () => {
    const repository = makeRepository({
      signInWithEmail: async () => {
        throw { code: 'invalid_credentials', message: 'Invalid login credentials, raw provider details' };
      },
    });
    const { getByLabelText, getByRole, getByTestId, findByText } = await renderWithAuth(
      <EmailAuthScreen mode="sign-in" />,
      repository,
    );

    await fireEvent.changeText(getByLabelText('Email address'), 'test@example.test');
    await fireEvent.changeText(getByLabelText('Password'), 'not-the-password');
    await fireEvent.press(getByTestId('email-auth-submit'));

    const message = await findByText("That email and password don't match. Check them and try again.");
    expect(message.props.accessibilityRole).toBe('alert');
    expect(getByRole('alert')).toBeTruthy();
    expect(message.props.children).not.toContain('raw provider details');
  });

  it('announces a retryable offline sign-in state', async () => {
    const repository = makeRepository({
      signInWithEmail: async () => {
        throw new TypeError('Failed to fetch http://private-local-host/path');
      },
    });
    const { getByLabelText, getByTestId, findByLabelText } = await renderWithAuth(
      <EmailAuthScreen mode="sign-in" />,
      repository,
    );

    await fireEvent.changeText(getByLabelText('Email address'), 'test@example.test');
    await fireEvent.changeText(getByLabelText('Password'), 'not-the-password');
    await fireEvent.press(getByTestId('email-auth-submit'));

    expect(await findByLabelText("Can't reach sign-in right now. Check your connection and retry.")).toBeTruthy();
  });

  it('shows only the development demo entry and no phone card', async () => {
    const { getByRole, queryByText } = await renderWithAuth(
      <AuthMethodPicker />,
      makeRepository({ mode: 'demo', demoLoginAvailable: true }),
    );

    expect(queryByText('Phone number')).toBeNull();
    expect(getByRole('button', { name: 'Preview Demo Mode' })).toBeTruthy();
  });

  it('disables the signup action until local signup is explicitly enabled', async () => {
    const { getByRole } = await renderWithAuth(
      <EmailAuthScreen mode="sign-up" />,
      makeRepository(),
    );
    const submit = getByRole('button', { name: 'Create account' });

    expect(submit.props.accessibilityState).toMatchObject({ disabled: true });
  });
  it('sends a password reset without revealing whether the account exists', async () => {
    const reset = jest.fn().mockResolvedValue(undefined);
    const { getByLabelText, getByRole, findByText } = await renderWithAuth(
      <EmailAuthScreen mode="sign-in" />, makeRepository({ mode: 'supabase', requestPasswordReset: reset }),
    );
    await fireEvent.changeText(getByLabelText('Email address'), ' PERSON@example.test ');
    await fireEvent.press(getByRole('button', { name: 'Forgot password? Send reset link' }));
    expect(reset).toHaveBeenCalledWith('person@example.test');
    expect(await findByText('If an account exists for that email, check your inbox for a reset link.')).toBeTruthy();
  });

  it('tells a new user to open the confirmation link when email confirmation is on', async () => {
    const { getByLabelText, getByRole, findByText } = await renderWithAuth(
      <EmailAuthScreen mode="sign-up" />,
      makeRepository({ mode: 'supabase', canSignUp: true, signUpWithEmail: async () => ({ status: 'confirmation-required' }) }),
    );
    await fireEvent.changeText(getByLabelText('Email address'), 'new@example.test');
    await fireEvent.changeText(getByLabelText('Create password'), 'long-enough-pass');
    await fireEvent.changeText(getByLabelText('Confirm password'), 'long-enough-pass');
    await fireEvent.press(getByRole('button', { name: 'Create account' }));
    expect(await findByText('We sent a confirmation link to new@example.test. Open it on this device to finish signing up.')).toBeTruthy();
  });

  it('keeps demo entry hidden for Supabase even when demo availability is set', async () => {
    const screen = await renderWithAuth(<AuthMethodPicker />, makeRepository({ mode: 'supabase', demoLoginAvailable: true }));
    expect(screen.queryByRole('button', { name: 'Preview Demo Mode' })).toBeNull();
  });

  it('hides the demo action in a non-development build', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, '__DEV__');
    Object.defineProperty(globalThis, '__DEV__', { value: false, configurable: true });
    try {
      const screen = await renderWithAuth(<AuthMethodPicker />, makeRepository({ mode: 'demo', demoLoginAvailable: true }));
      expect(screen.queryByRole('button', { name: 'Preview Demo Mode' })).toBeNull();
      await screen.unmount();
    } finally {
      if (descriptor) Object.defineProperty(globalThis, '__DEV__', descriptor);
    }
  });

  it('has a password hint and an accessible visibility toggle', async () => {
    const screen = await renderWithAuth(<EmailAuthScreen mode="sign-up" />, makeRepository({ canSignUp: true }));
    expect(screen.getByText('Choose a unique password of at least 8 characters.')).toBeTruthy();
    expect(screen.getByLabelText('Create password').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Create password').props.secureTextEntry).toBe(false);
  });

});
