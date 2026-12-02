import type { ReactNode } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from 'react-native';

import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoOnboardingRepository } from '@/src/onboarding/demoRepository';
import type { OnboardingRepository } from '@/src/onboarding/types';
import { OnboardingAccessGate } from '@/src/components/onboarding/OnboardingAccessGate';

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const native = jest.requireActual('react-native') as typeof import('react-native');
  return {
    Redirect: ({ href }: { href: string }) => React.createElement(native.Text, { testID: 'route-redirect' }, href),
  };
});

class MemoryStorage implements KeyValueStorage {
  private values = new Map<string, string>();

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

const USER_ID = '00000000-0000-4000-8000-000000000004';

async function renderGate(repository: OnboardingRepository, children?: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <OnboardingAccessGate repository={repository} userId={USER_ID}>
        {children}
      </OnboardingAccessGate>
    </SafeAreaProvider>,
  );
}

describe('onboarding access guard', () => {
  it('redirects a signed-in user with incomplete progress back to onboarding', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    const ui = await renderGate(repository);

    await waitFor(() => expect(ui.getByTestId('route-redirect').props.children).toBe('/onboarding'));
  });

  it('allows protected tabs only after the server-shaped completion state is complete', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: 'lugazi' } });
    await repository.saveStep(USER_ID, {
      nextStep: 'profile',
      fields: { consentState: 'accepted', consentVersion: 'chapchap-onboarding-notice-v1' },
    });
    await repository.saveStep(USER_ID, { nextStep: 'interests', fields: { displayName: 'Ayo Demo' } });
    await repository.saveStep(USER_ID, { nextStep: 'privacy', fields: { interestSlugs: [] } });
    await repository.saveStep(USER_ID, { nextStep: 'welcome', fields: { profileVisibility: 'restricted' } });
    await repository.complete(USER_ID);

    const ui = await renderGate(repository, <Text>Protected tabs</Text>);
    expect(await ui.findByText('Protected tabs')).toBeTruthy();
    expect(ui.queryByTestId('route-redirect')).toBeNull();
  });

  it('allows completion without campus but does not claim verification', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: null, displayName: 'Ayo' } });
    await repository.saveStep(USER_ID, { nextStep: 'welcome', fields: { consentState: 'accepted', consentVersion: 'chapchap-onboarding-notice-v1' } });
    await repository.complete(USER_ID);
    const ui = await renderGate(repository, <Text>Protected tabs</Text>);
    expect(await ui.findByText('Protected tabs')).toBeTruthy();
    expect((await repository.getState(USER_ID)).verificationStatus).toBe('pending');
  });

  it('fails closed and offers a retry when the onboarding state cannot be checked', async () => {
    const repository: OnboardingRepository = {
      mode: 'local-supabase',
      configurationNotice: null,
      getState: async () => { throw new Error('private provider response'); },
      saveStep: async () => { throw new Error('not used'); },
      complete: async () => { throw new Error('not used'); },
    };
    const ui = await renderGate(repository);

    expect(await ui.findByRole('alert')).toBeTruthy();
    await fireEvent.press(ui.getByTestId('retry-onboarding-gate'));
    expect(await ui.findByText('We couldn’t check your progress')).toBeTruthy();
    expect(ui.getByRole('alert').props.children).not.toContain('private provider response');
  });
});
