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
  it('runs campus, transparent age/consent, profile, interests, privacy and pending welcome screens', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoOnboardingRepository(storage);
    const ui = await renderFlow(repository);

    await ui.findByText('Which campus feels like yours?');
    expect(ui.getByText('This is a sample choice only. Selecting a campus does not verify school membership or grant real student access.')).toBeTruthy();
    await ui.findByTestId('campus-namugongo');
    expect(ui.getByText(/Selecting a campus does not verify school membership or grant real student access/)).toBeTruthy();
    await fireEvent.press(ui.getByTestId('campus-namugongo'));
    await waitFor(() => expect(ui.getByRole('button', { name: 'Continue to age & consent →' }).props.accessibilityState).toMatchObject({ disabled: false }));
    await fireEvent.press(ui.getByRole('button', { name: 'Continue to age & consent →' }));

    expect(await ui.findByText('Age & consent')).toBeTruthy();
    expect(ui.getByText(/intended for ages 17–20/)).toBeTruthy();
    expect(ui.getByText(/does not check anyone’s age or eligibility/)).toBeTruthy();
    expect(ui.queryByLabelText('Date of birth')).toBeNull();
    expect(ui.queryByLabelText('Age')).toBeNull();
    const consent = ui.getByTestId('onboarding-consent-checkbox');
    expect(consent.props.accessibilityState).toMatchObject({ checked: false });
    expect(ui.getByRole('button', { name: 'Continue to profile →' }).props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(consent);
    await fireEvent.press(ui.getByRole('button', { name: 'Continue to profile →' }));

    expect(await ui.findByText('Set up your space')).toBeTruthy();
    expect(ui.getByText(/avoid private contact or school ID details/i)).toBeTruthy();
    await fireEvent.changeText(ui.getByLabelText('Display name'), 'Ayo');
    await fireEvent.changeText(ui.getByLabelText('Short bio · optional'), 'I enjoy music and coding.');
    await fireEvent.press(ui.getByRole('radio', { name: 'They/Them' }));
    await fireEvent.press(ui.getByRole('button', { name: 'Continue to interests →' }));

    expect(await ui.findByText('What do you enjoy?')).toBeTruthy();
    await fireEvent.press(ui.getByRole('checkbox', { name: 'Music' }));
    await fireEvent.press(ui.getByRole('button', { name: 'Continue to privacy →' }));

    expect(await ui.findByText('Choose your privacy')).toBeTruthy();
    expect(ui.getByRole('radio', { name: 'Only you · recommended' }).props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(ui.getByRole('button', { name: 'Review and finish →' }));

    expect(await ui.findByText('Welcome, Ayo!')).toBeTruthy();
    expect(ui.getByTestId('welcome-campus').props.children).toBe('Namugongo');
    expect(ui.getByTestId('community-access-status').props.children).toBe('Demo only');
    expect(ui.queryByText('Verified today')).toBeNull();
    expect(ui.getByText(/does not check age or provide real-user access/)).toBeTruthy();

    await fireEvent.press(ui.getByRole('button', { name: 'Continue to ChapChap →' }));
    await waitFor(async () => expect((await repository.getState(USER_ID)).isComplete).toBe(true));
    expect((await repository.getState(USER_ID)).verificationStatus).toBe('pending');
    expect((await repository.getState(USER_ID)).profileVisibility).toBe('restricted');
  });

  it('restores the saved current screen when an authenticated session mounts again', async () => {
    const storage = new MemoryStorage();
    const repository = new DemoOnboardingRepository(storage);
    await repository.saveStep(USER_ID, { nextStep: 'age-consent', fields: { campusSlug: 'bweyogerere' } });
    await repository.saveStep(USER_ID, {
      nextStep: 'profile',
      fields: { consentState: 'accepted', consentVersion: 'chapchap-onboarding-notice-v1' },
    });

    const { findByText, getByLabelText } = await renderFlow(new DemoOnboardingRepository(storage));
    expect(await findByText('Set up your space')).toBeTruthy();
    expect(getByLabelText('Display name').props.value).toBe('');
  });

  it('uses only the synthetic catalog options in demo onboarding', async () => {
    expect(DEMO_INTERESTS.map((item) => item.slug)).toEqual([
      'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games',
    ]);
  });
});
