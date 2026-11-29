import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { backendUnavailableFailure } from '@/src/backend/errors';
import { DemoBackendRepository } from '@/src/backend/demoRepository';
import type { BackendRepository } from '@/src/backend/types';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DiscoverScreen } from '@/src/components/DiscoverScreen';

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

function renderScreen(repository: BackendRepository) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <DiscoverScreen repository={repository} />
    </SafeAreaProvider>,
  );
}

describe('Discover sample catalogue', () => {
  it('labels demo mode clearly and renders synthetic campuses, groups, and sample members', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByRole, getByText } = await renderScreen(repository);

    expect(getByText('DEMO MODE · SYNTHETIC FIXTURES')).toBeTruthy();
    expect(await findByText('Ari Example')).toBeTruthy();
    expect(getByText('Choose a campus')).toBeTruthy();
    expect(getByRole('button', { name: 'Bweyogerere' })).toBeTruthy();
    expect(getByRole('button', { name: 'Namugongo' })).toBeTruthy();
    expect(getByRole('button', { name: 'Lugazi' })).toBeTruthy();
    expect(getByText('Study Sprint Circle')).toBeTruthy();
    expect(getByText('Fictional sample members')).toBeTruthy();
    expect(getByText('These made-up names and interests are local demo examples only. They do not represent real students or accounts.')).toBeTruthy();
  });

  it('filters the catalogue by campus and interest with accessible controls', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { getByRole, getByText, queryByText } = await renderScreen(repository);

    await waitFor(() => expect(getByText('Study Sprint Circle')).toBeTruthy());
    await fireEvent.press(getByRole('button', { name: 'Namugongo' }));

    expect(getByText('Creative Corner')).toBeTruthy();
    expect(queryByText('Study Sprint Circle')).toBeNull();
    expect(getByText('Lumi Sample')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'All campuses' }));
    await fireEvent.press(getByRole('checkbox', { name: 'Football' }));

    expect(getByText('Weekend Football')).toBeTruthy();
    expect(queryByText('Creative Corner')).toBeNull();
    expect(getByText('Kito Demo')).toBeTruthy();

    await fireEvent.press(getByRole('checkbox', { name: 'Music' }));
    expect(getByText('Creative Corner')).toBeTruthy();
    expect(getByText('Lumi Sample')).toBeTruthy();
  });

  it('shows a safe retry state when an optional local backend is unavailable', async () => {
    const failure = backendUnavailableFailure();
    const repository: BackendRepository = {
      mode: 'local-supabase',
      configurationNotice: null,
      getCampuses: async () => { throw failure; },
      getInterests: async () => { throw failure; },
      getGroups: async () => { throw failure; },
      getFictionalMembers: async () => { throw failure; },
      getSelectedCampus: async () => null,
      setSelectedCampus: async () => undefined,
    };
    const { findByRole } = await renderScreen(repository);

    expect(await findByRole('alert')).toBeTruthy();
    expect(await findByRole('button', { name: 'Retry catalogue' })).toBeTruthy();
  });
});
