import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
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

function wrapDemoRepository(
  demoRepository: DemoBackendRepository,
  overrides: Partial<BackendRepository> = {},
): BackendRepository {
  return {
    mode: demoRepository.mode,
    configurationNotice: demoRepository.configurationNotice,
    getCampuses: () => demoRepository.getCampuses(),
    getInterests: () => demoRepository.getInterests(),
    discoverCommunity: (campus, interest, cursor, pageSize) => demoRepository.discoverCommunity(
      campus,
      interest,
      cursor,
      pageSize,
    ),
    getSelectedCampus: () => demoRepository.getSelectedCampus(),
    setSelectedCampus: (campus) => demoRepository.setSelectedCampus(campus),
    ...overrides,
  };
}

async function renderScreen(repository: BackendRepository, width = 390) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width, height: 844 },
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

// VirtualizedList schedules a batched cell update after interactions. Let it
// settle inside React's test boundary before the next test starts.
afterEach(async () => {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 100)); });
});

describe('Discover safe community groups', () => {
  it('shows the campus hero, safe group cards, and clearly illustrative campus moments', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByRole, getByTestId, getByText, queryByText } = await renderScreen(repository);

    expect(getByText('Demo · sample content')).toBeTruthy();
    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    expect(getByRole('header', { name: 'Find your campus community.' })).toBeTruthy();
    expect(
      getByRole('image', {
        name: 'Students and a teacher in school uniform standing in front of the Naalya S.S. Bweyogerere campus crest',
      }),
    ).toBeTruthy();
    expect(getByTestId('discover-group-grid-2-column')).toBeTruthy();
    expect(getByText('Choose a campus')).toBeTruthy();
    expect(getByRole('button', { name: 'All campuses' })).toBeTruthy();
    expect(getByRole('button', { name: 'Bweyogerere' })).toBeTruthy();
    expect(getByRole('button', { name: 'Namugongo' })).toBeTruthy();
    expect(getByRole('button', { name: 'Lugazi' })).toBeTruthy();
    expect(getByRole('checkbox', { name: 'All interests' })).toBeTruthy();
    expect(getByRole('header', { name: 'Interest groups' })).toBeTruthy();
    expect(getByRole('header', { name: 'Campus moments' })).toBeTruthy();
    expect(getByText('Sample ideas only — not live posts or event listings.')).toBeTruthy();
    expect(getByText('Groups are listed A–Z by title. No popularity or profile scores are used.')).toBeTruthy();
    expect(queryByText('Ari')).toBeNull();
  });

  it('does not show illustrative campus moments on a non-demo backend', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    const repository = wrapDemoRepository(demoRepository, { mode: 'supabase' });
    const { findByText, queryByText } = await renderScreen(repository);
    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    expect(queryByText('Campus moments')).toBeNull();
    expect(queryByText('Sample ideas only — not live posts or event listings.')).toBeNull();
  });

  it('filters groups by campus and interest', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByRole, getByText, queryByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Namugongo' }));

    expect(await findByText('Creative Corner')).toBeTruthy();
    expect(getByText('Board Game Break')).toBeTruthy();
    expect(queryByText('Study Sprint Circle')).toBeNull();

    await fireEvent.press(getByRole('checkbox', { name: 'Music' }));
    expect(await findByText('Creative Corner')).toBeTruthy();
    expect(queryByText('Board Game Break')).toBeNull();

    await fireEvent.press(getByRole('button', { name: 'All campuses' }));
    await fireEvent.press(getByRole('checkbox', { name: 'All interests' }));
    expect(await findByText('Weekend Football')).toBeTruthy();
  });

  it('rolls the campus filter back when its optimistic device save fails', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    const repository = wrapDemoRepository(demoRepository, {
      setSelectedCampus: async (campus) => {
        if (campus === 'namugongo') throw new Error('storage write failed');
        await demoRepository.setSelectedCampus(campus);
      },
    });
    const { findByText, getByRole, getByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Namugongo' }));

    expect(await findByText('We could not save that campus filter. Your previous selection has been restored.')).toBeTruthy();
    expect(getByRole('button', { name: 'All campuses' }).props.accessibilityState).toMatchObject({ selected: true });
    expect(getByRole('button', { name: 'Namugongo' }).props.accessibilityState).toMatchObject({ selected: false });
    expect(getByText('Study Sprint Circle')).toBeTruthy();
  });

  it('keeps the newest campus selection when an earlier save fails late', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    let rejectFirstSave: ((error: Error) => void) | undefined;
    const firstSave = new Promise<void>((_resolve, reject) => {
      rejectFirstSave = reject;
    });
    const repository = wrapDemoRepository(demoRepository, {
      setSelectedCampus: (campus) => campus === 'namugongo'
        ? firstSave
        : demoRepository.setSelectedCampus(campus),
    });
    const { findByText, getByRole, queryByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Namugongo' }));
    await fireEvent.press(getByRole('button', { name: 'Lugazi' }));
    rejectFirstSave?.(new Error('slow earlier write failed'));

    expect(await findByText('Green Steps Club')).toBeTruthy();
    expect(getByRole('button', { name: 'Lugazi' }).props.accessibilityState).toMatchObject({ selected: true });
    expect(queryByText('We could not save that campus filter. Your previous selection has been restored.')).toBeNull();
  });

  it('renders an accessible static loading skeleton before a slow catalogue resolves', async () => {
    const repository: BackendRepository = {
      mode: 'local-supabase',
      configurationNotice: null,
      getCampuses: () => new Promise(() => undefined),
      getInterests: () => new Promise(() => undefined),
      getSelectedCampus: () => new Promise(() => undefined),
      setSelectedCampus: async () => undefined,
      discoverCommunity: async () => ({ items: [], nextCursor: null }),
    };
    const { getByRole, getByTestId } = await renderScreen(repository);

    expect(getByRole('progressbar', { name: 'Loading community groups' })).toBeTruthy();
    expect(getByTestId('discover-campus-hero-image')).toBeTruthy();
  });

  it('recovers from an unavailable network/backend with a visible retry action', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    let attempts = 0;
    const repository = wrapDemoRepository(demoRepository, {
      mode: 'local-supabase',
      discoverCommunity: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error('network unavailable');
        return { items: [groupOne], nextCursor: null };
      },
    });
    const { findByRole, findByText } = await renderScreen(repository);

    expect(await findByText('Connection hiccup')).toBeTruthy();
    expect(await findByText('We could not load campus groups. Check your connection and try again.')).toBeTruthy();
    await fireEvent.press(await findByRole('button', { name: 'Retry groups' }));

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    expect(attempts).toBe(2);
  });

  it('keeps loaded cards after a next-page failure and retries the same cursor', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    let nextPageAttempts = 0;
    const requestedCursors: (string | null)[] = [];
    const repository = wrapDemoRepository(demoRepository, {
      discoverCommunity: async (_campus, _interest, cursor) => {
        requestedCursors.push(cursor);
        if (cursor === null) return { items: [groupOne], nextCursor: 'page-two' };
        nextPageAttempts += 1;
        if (nextPageAttempts === 1) throw new Error('temporary connection loss');
        return { items: [groupOne, groupTwo, groupTwo], nextCursor: null };
      },
    });
    const { findByRole, findByText, getAllByText, getByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(await findByRole('button', { name: 'Load more groups' }));
    expect(await findByText('More groups could not be loaded. Check your connection and retry.')).toBeTruthy();
    expect(getByText('Study Sprint Circle')).toBeTruthy();

    await fireEvent.press(await findByRole('button', { name: 'Retry loading more groups' }));
    expect(await findByText('Weekend Football')).toBeTruthy();
    expect(getAllByText('Study Sprint Circle')).toHaveLength(1);
    expect(getAllByText('Weekend Football')).toHaveLength(1);
    expect(requestedCursors).toEqual([null, 'page-two', 'page-two']);
  });

  it('does not issue duplicate requests while a next page is in flight', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    let resolvePage: ((page: { items: CommunityDiscoveryItem[]; nextCursor: null }) => void) | undefined;
    const pendingPage = new Promise<{ items: CommunityDiscoveryItem[]; nextCursor: null }>((resolve) => {
      resolvePage = resolve;
    });
    const requestedCursors: (string | null)[] = [];
    const repository = wrapDemoRepository(demoRepository, {
      discoverCommunity: async (_campus, _interest, cursor) => {
        requestedCursors.push(cursor);
        return cursor === null ? { items: [groupOne], nextCursor: 'page-two' } : pendingPage;
      },
    });
    const { findByRole, findByText, getAllByText } = await renderScreen(repository);
    await findByText(groupOne.title);
    const loadMore = await findByRole('button', { name: 'Load more groups' });
    await fireEvent.press(loadMore);
    await fireEvent.press(loadMore);
    expect(requestedCursors).toEqual([null, 'page-two']);
    await act(async () => {
      resolvePage?.({ items: [groupTwo], nextCursor: null });
      await pendingPage;
    });
    expect(await findByText(groupTwo.title)).toBeTruthy();
    expect(getAllByText(groupTwo.title)).toHaveLength(1);
    expect(requestedCursors).toEqual([null, 'page-two']);
  });

  it('deduplicates repeated IDs on the first page before rendering', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    const repository = wrapDemoRepository(demoRepository, {
      discoverCommunity: async () => ({ items: [groupOne, groupOne, groupTwo], nextCursor: null }),
    });
    const { findByText, getAllByText } = await renderScreen(repository);

    await findByText(groupOne.title);
    expect(getAllByText(groupOne.title)).toHaveLength(1);
    expect(getAllByText(groupTwo.title)).toHaveLength(1);
  });

  it('deduplicates repeated IDs, including duplicates within a returned page', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    const repository = wrapDemoRepository(demoRepository, {
      discoverCommunity: async (_campus, _interest, cursor) => cursor === null
        ? { items: [groupOne], nextCursor: 'page-two' }
        : { items: [groupOne, groupTwo, groupTwo], nextCursor: null },
    });
    const { findByRole, findByText, getAllByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(await findByRole('button', { name: 'Load more groups' }));

    await waitFor(() => expect(getAllByText('Weekend Football')).toHaveLength(1));
    expect(getAllByText('Study Sprint Circle')).toHaveLength(1);
  });

  it('stops a non-advancing cursor, preserves current cards, and offers a real refresh', async () => {
    const demoRepository = new DemoBackendRepository(new MemoryStorage());
    let initialRequests = 0;
    const repository = wrapDemoRepository(demoRepository, {
      discoverCommunity: async (_campus, _interest, cursor) => {
        if (cursor === null) {
          initialRequests += 1;
          return { items: [groupOne], nextCursor: initialRequests === 1 ? 'stuck-cursor' : null };
        }
        return { items: [groupTwo], nextCursor: cursor };
      },
    });
    const { findByRole, findByText, getByText, queryByText } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(await findByRole('button', { name: 'Load more groups' }));

    expect(await findByText('The next page did not advance. Refresh groups to start from the beginning.')).toBeTruthy();
    expect(getByText('Study Sprint Circle')).toBeTruthy();
    expect(queryByText('Weekend Football')).toBeNull();
    expect(queryByText('You’re all caught up.')).toBeNull();

    await fireEvent.press(await findByRole('button', { name: 'Refresh groups' }));
    expect(await findByText('You’re all caught up.')).toBeTruthy();
    expect(initialRequests).toBe(2);
  });

  it('shows a filter-aware empty state with a clear-filters action', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByRole } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Bweyogerere' }));
    await fireEvent.press(getByRole('checkbox', { name: 'Environment' }));

    expect(await findByText('No groups match these filters')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Clear filters' }));
    expect(await findByText('Study Sprint Circle')).toBeTruthy();
  });

  it('keeps a visible illustration fallback when a bundled image reports an error', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByTestId, queryByTestId } = await renderScreen(repository);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    await fireEvent(getByTestId('discover-campus-hero-image'), 'error');
    expect(getByTestId('discover-campus-hero-image-fallback')).toBeTruthy();
    expect(queryByTestId('discover-campus-hero-image')).toBeNull();

    await fireEvent(getByTestId('campus-moment-image-study'), 'error');
    expect(getByTestId('campus-moment-image-study-fallback')).toBeTruthy();
    expect(queryByTestId('campus-moment-image-study')).toBeNull();
  });

  it('uses a single-column group layout on small viewports', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByTestId } = await renderScreen(repository, 320);

    expect(await findByText('Study Sprint Circle')).toBeTruthy();
    expect(getByTestId('discover-group-grid-1-column')).toBeTruthy();
  });

  it('does not run result motion when the system requests reduced motion', async () => {
    const reduceMotionSpy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timingSpy = jest.spyOn(Animated, 'timing');
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByText, getByRole } = await renderScreen(repository);

    try {
      expect(await findByText('Study Sprint Circle')).toBeTruthy();
      await fireEvent.press(getByRole('checkbox', { name: 'Environment' }));
      expect(await findByText('Green Steps Club')).toBeTruthy();
      expect(timingSpy).not.toHaveBeenCalled();
    } finally {
      timingSpy.mockRestore();
      reduceMotionSpy.mockRestore();
    }
  });

  it('opens the private report sheet with bounded reasons and no unsupported review-time promise', async () => {
    const repository = new DemoBackendRepository(new MemoryStorage());
    const { findByRole, findByText, getByRole } = await renderScreen(repository);

    expect(await findByText('Weekend Football')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Report Weekend Football' }));

    expect(await findByRole('header', { name: 'Report this group' })).toBeTruthy();
    expect(await findByRole('radio', { name: /Harassment/i })).toBeTruthy();
    expect(await findByText(/only you can see your report status/i)).toBeTruthy();
    expect(await findByText(/no response time is guaranteed/i)).toBeTruthy();
    expect(await findByText(/for immediate danger, contact local emergency services or a trusted adult/i)).toBeTruthy();
    expect(await findByRole('button', { name: 'Close report sheet' })).toBeTruthy();
  });

  it('shows a safe retry state when the optional catalogue is unavailable', async () => {
    const failure = backendUnavailableFailure();
    const repository: BackendRepository = {
      mode: 'unavailable',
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
