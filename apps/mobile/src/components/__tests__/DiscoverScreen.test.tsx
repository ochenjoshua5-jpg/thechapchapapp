import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { backendUnavailableFailure } from '@/src/backend/errors';
import { DemoBackendRepository } from '@/src/backend/demoRepository';
import type { BackendRepository, CommunityDiscoveryItem } from '@/src/backend/types';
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

const groupOne: CommunityDiscoveryItem = {
  id: 'group-one',
  kind: 'group',
  campusSlug: 'bweyogerere',
  title: 'Study Sprint Circle',
  summary: 'A friendly space for quiet study.',
  interestSlugs: ['reading', 'study-skills'],
};
const groupTwo: CommunityDiscoveryItem = {
  id: 'group-two',
  kind: 'group',
  campusSlug: 'bweyogerere',
  title: 'Weekend Football',
  summary: 'Talk about friendly matches.',
  interestSlugs: ['football'],
};

describe('Discover safe community groups', () => {
  it('labels demo mode and renders only community group cards, not person profiles', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByRole, getByText, queryByText } = await renderScreen(repository);

    expect(getByText('DEMO MODE · SYNTHETIC FIXTURES')).toBeTruthy();
    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    expect(getByText('Choose a campus')).toBeTruthy();
    expect(getByRole('button', { name: 'Bweyogerere' })).toBeTruthy();
    expect(getByRole('button', { name: 'Namugongo' })).toBeTruthy();
    expect(getByRole('button', { name: 'Lugazi' })).toBeTruthy();
    expect(getByText('Interest groups')).toBeTruthy();
    expect(queryByText('Ari Example')).toBeNull();
    expect(queryByText('Fictional sample members')).toBeNull();
    expect(getByText('Groups are sorted A–Z. Discovery does not use profile, popularity, or compatibility scores.')).toBeTruthy();
  });

  it('filters community cards by campus and selected interest', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { getByRole, getByText, queryByText } = await renderScreen(repository);

    await waitFor(() => expect(getByText('Study Sprint Circle')).toBeTruthy());
    await fireEvent.press(getByRole('button', { name: 'Namugongo' }));

    expect(getByText('Creative Corner')).toBeTruthy();
    expect(getByText('Board Game Break')).toBeTruthy();
    expect(queryByText('Study Sprint Circle')).toBeNull();

    await fireEvent.press(getByRole('checkbox', { name: 'Music' }));
    expect(getByText('Creative Corner')).toBeTruthy();
    expect(queryByText('Board Game Break')).toBeNull();

    await fireEvent.press(getByRole('button', { name: 'All campuses' }));
    await fireEvent.press(getByRole('checkbox', { name: 'All interests' }));
    expect(getByText('Weekend Football')).toBeTruthy();
  });

  it('does not render duplicate group cards when loading the next page', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    const repository: BackendRepository = {
      ...demoRepository,
      getCampuses: () => demoRepository.getCampuses(),
      getInterests: () => demoRepository.getInterests(),
      getSelectedCampus: () => demoRepository.getSelectedCampus(),
      setSelectedCampus: (campus) => demoRepository.setSelectedCampus(campus),
      discoverCommunity: async (_campus, _interest, cursor) => cursor === null
        ? { items: [groupOne], nextCursor: 'page-two' }
        : { items: [groupOne, groupTwo], nextCursor: null },
    };
    const { findByRole, findByText, getAllByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(await findByRole('button', { name: 'Load more groups' }));

    await waitFor(() => expect(getAllByText('Weekend Football')).toHaveLength(1));
    expect(getAllByText('Study Sprint Circle')).toHaveLength(1);
  });

  it('shows a safe retry state when an optional local backend is unavailable', async () => {
    const failure = backendUnavailableFailure();
    const repository: BackendRepository = {
      mode: 'local-supabase',
      configurationNotice: null,
      getCampuses: async () => { throw failure; },
      getInterests: async () => { throw failure; },
      discoverCommunity: async () => { throw failure; },
      getSelectedCampus: async () => null,
      setSelectedCampus: async () => undefined,
    };
    const { findByRole } = await renderScreen(repository);

    expect(await findByRole('alert')).toBeTruthy();
    expect(await findByRole('button', { name: 'Retry catalogue' })).toBeTruthy();
  });
});
