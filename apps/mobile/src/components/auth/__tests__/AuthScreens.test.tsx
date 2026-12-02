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

  it('keeps signup gated and announces that phone OTP is not available', async () => {
    const { getByText, getByRole } = await renderWithAuth(
      <AuthMethodPicker />,
      makeRepository({ mode: 'demo', demoLoginAvailable: true }),
    );

    expect(getByText('Phone number')).toBeTruthy();
    expect(getByText('Phone sign-in is not available yet')).toBeTruthy();
    expect(getByText('New account creation is not available yet.')).toBeTruthy();
    expect(getByText('Guest activity is saved only on this device and is not shared with other accounts.')).toBeTruthy();
    expect(getByRole('button', { name: 'Continue as guest' })).toBeTruthy();
  });

  it('disables the signup action until local signup is explicitly enabled', async () => {
    const { getByRole } = await renderWithAuth(
      <EmailAuthScreen mode="sign-up" />,
      makeRepository(),
    );
    const submit = getByRole('button', { name: 'Create account' });

    expect(submit.props.accessibilityState).toMatchObject({ disabled: true });
  });
});
