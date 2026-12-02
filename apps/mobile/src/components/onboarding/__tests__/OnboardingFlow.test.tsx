import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DemoBackendRepository } from '@/src/backend/demoRepository';
import { DEMO_INTERESTS } from '@/src/backend/demoData';
import { DemoOnboardingRepository } from '@/src/onboarding/demoRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { OnboardingFlow } from '@/src/components/onboarding/OnboardingFlow';

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
  Redirect: () => null,
}));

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
const catalogueRepository = new DemoBackendRepository(new MemoryStorage());

function renderFlow(repository: DemoOnboardingRepository) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <OnboardingFlow
        catalogueRepository={catalogueRepository}
        repository={repository}
        userId={USER_ID}
      />
    </SafeAreaProvider>,
  );
}

describe('resumable onboarding screens', () => {
  it('completes three screens without choosing a campus and keeps discovery private', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    const ui = await renderFlow(repository);
    await ui.findByText('Set up your space');
    expect(ui.getByRole('radio', { name: 'Prefer not to say' }).props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.changeText(ui.getByLabelText('Display name'), 'Ayo Demo');
    await fireEvent.press(ui.getByRole('button', { name: 'Continue to interests →' }));
    expect(await ui.findByText('What do you enjoy?')).toBeTruthy();
    await fireEvent.press(ui.getByRole('checkbox', { name: 'Music' }));
    await fireEvent.press(ui.getByRole('button', { name: 'Continue to privacy →' }));
    expect(await ui.findByText('Community guidelines')).toBeTruthy();
    expect(ui.getByLabelText('Show me in Mukwanos discovery').props.disabled).toBe(true);
    await fireEvent.press(ui.getByTestId('onboarding-consent-checkbox'));
    await fireEvent.press(ui.getByRole('button', { name: 'Finish setup →' }));
    await waitFor(async () => expect((await repository.getState(USER_ID)).isComplete).toBe(true));
    expect((await repository.getState(USER_ID))).toMatchObject({ campusSlug: null, profileVisibility: 'restricted', consentState: 'accepted' });
  });

  it('requires one interest and limits the selection to five', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: 'lugazi' } });
    await repository.saveStep(USER_ID, { nextStep: 'profile', fields: { consentState: 'accepted', consentVersion: 'chapchap-onboarding-notice-v1' } });
    await repository.saveStep(USER_ID, { nextStep: 'interests', fields: { displayName: 'Demo' } });
    const ui = await renderFlow(repository);
    await ui.findByText('What do you enjoy?');
    const next = ui.getByRole('button', { name: 'Continue to privacy →' });
    expect(next.props.accessibilityState).toMatchObject({ disabled: true });
    for (const label of ['Reading', 'Music', 'Football', 'Art & design', 'Coding']) {
      await fireEvent.press(ui.getByRole('checkbox', { name: label }));
    }
    expect(next.props.accessibilityState).toMatchObject({ disabled: false });
    expect(ui.getByRole('checkbox', { name: 'Environment' }).props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(ui.getByRole('checkbox', { name: 'Music' }));
    expect(ui.getByRole('checkbox', { name: 'Environment' }).props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('restores a saved profile draft at interests', async () => {
    const repository = new DemoOnboardingRepository(new MemoryStorage());
    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { displayName: 'Ayo Demo', campusSlug: null } });
    const ui = await renderFlow(repository);
    expect(await ui.findByText('What do you enjoy?')).toBeTruthy();
  });

  it('uses only the synthetic catalog options in demo onboarding', async () => {
    expect(DEMO_INTERESTS.map((item) => item.slug)).toEqual([
      'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games',
    ]);
  });
});
