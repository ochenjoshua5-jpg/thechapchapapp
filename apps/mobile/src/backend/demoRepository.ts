import {
  BackendFailure,
  invalidCursorFailure,
  invalidSelectionFailure,
} from '@/src/backend/errors';
import { DEMO_CAMPUSES, DEMO_GROUPS, DEMO_INTERESTS } from '@/src/backend/demoData';
import { DEFAULT_DISCOVERY_PAGE_SIZE, SELECTED_CAMPUS_KEY } from '@/src/backend/catalogConstants';
import type {
  BackendRepository,
  CampusSlug,
  CommunityDiscoveryItem,
  InterestSlug,
  Page,
} from '@/src/backend/types';
import type { KeyValueStorage } from '@/src/auth/storage';

// Preserve existing imports while callers move to the fixture-independent module.
export { DEFAULT_DISCOVERY_PAGE_SIZE, SELECTED_CAMPUS_KEY } from '@/src/backend/catalogConstants';
const MAX_DISCOVERY_PAGE_SIZE = 50;

const VALID_CAMPUSES: readonly CampusSlug[] = ['bweyogerere', 'namugongo', 'lugazi'];
const VALID_INTERESTS: readonly InterestSlug[] = [
  'reading',
  'music',
  'football',
  'art',
  'coding',
  'environment',
  'study-skills',
  'board-games',
];

type DemoCursor = {
  v: 1;
  campus: CampusSlug | null;
  interest: InterestSlug | null;
  titleKey: string;
  id: string;
};

function isCampusSlug(value: string | null): value is CampusSlug {
  return value !== null && VALID_CAMPUSES.includes(value as CampusSlug);
}

function isInterestSlug(value: unknown): value is InterestSlug {
  return typeof value === 'string' && VALID_INTERESTS.includes(value as InterestSlug);
}

function compareText(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function compareGroups(left: CommunityDiscoveryItem, right: CommunityDiscoveryItem): number {
  const byTitle = compareText(left.title.trim().toLowerCase(), right.title.trim().toLowerCase());
  return byTitle || compareText(left.id, right.id);
}

function encodeCursor(cursor: DemoCursor): string {
  return `d7:${encodeURIComponent(JSON.stringify(cursor))}`;
}

function decodeCursor(
  value: string | null,
  campus: CampusSlug | null,
  interest: InterestSlug | null,
): DemoCursor | null {
  if (value === null) return null;
  if (!value.startsWith('d7:') || value.length > 2048) {
    throw invalidCursorFailure();
  }

  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value.slice(3)));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw invalidCursorFailure();
    }
    const record = parsed as Record<string, unknown>;
    if (
      record.v !== 1
      || record.campus !== campus
      || record.interest !== interest
      || typeof record.titleKey !== 'string'
      || typeof record.id !== 'string'
      || record.titleKey.length === 0
      || record.id.length === 0
    ) {
      throw invalidCursorFailure();
    }
    return record as DemoCursor;
  } catch (error) {
    if (error instanceof BackendFailure) throw error;
    throw invalidCursorFailure();
  }
}

function validatePageSize(pageSize: number): void {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_DISCOVERY_PAGE_SIZE) {
    throw invalidSelectionFailure();
  }
}

function toDiscoveryItem(item: CommunityDiscoveryItem): CommunityDiscoveryItem {
  // Explicit projection keeps demo pages byte-for-byte aligned with the public DTO allow-list.
  return {
    id: item.id,
    kind: 'group',
    campusSlug: item.campusSlug,
    title: item.title,
    summary: item.summary,
    interestSlugs: [...item.interestSlugs],
  };
}

/** Deterministic synthetic catalogue; all persistent state stays on this device. */
export class DemoBackendRepository implements BackendRepository {
  readonly mode = 'demo' as const;

  constructor(
    private readonly storage: KeyValueStorage,
    readonly configurationNotice: string | null = null,
  ) {}

  async getCampuses() {
    return DEMO_CAMPUSES.map((campus) => ({ ...campus }));
  }

  async getInterests() {
    return DEMO_INTERESTS.map((interest) => ({ ...interest }));
  }

  async discoverCommunity(
    campus: CampusSlug | null,
    interest: InterestSlug | null,
    cursor: string | null,
    pageSize = DEFAULT_DISCOVERY_PAGE_SIZE,
  ): Promise<Page<CommunityDiscoveryItem>> {
    if (campus !== null && !VALID_CAMPUSES.includes(campus)) {
      throw invalidSelectionFailure();
    }
    if (interest !== null && !isInterestSlug(interest)) {
      throw invalidSelectionFailure();
    }
    validatePageSize(pageSize);
    const decodedCursor = decodeCursor(cursor, campus, interest);

    const candidates = DEMO_GROUPS
      .filter((group) => (!campus || group.campusSlug === campus)
        && (!interest || group.interestSlugs.includes(interest)))
      .map(toDiscoveryItem)
      .sort(compareGroups)
      .filter((group) => {
        if (!decodedCursor) return true;
        return compareText(group.title.trim().toLowerCase(), decodedCursor.titleKey) > 0
          || (group.title.trim().toLowerCase() === decodedCursor.titleKey
            && compareText(group.id, decodedCursor.id) > 0);
      });

    const items = candidates.slice(0, pageSize);
    const hasMore = candidates.length > pageSize;
    const lastItem = items[items.length - 1];

    return {
      items,
      nextCursor: hasMore && lastItem
        ? encodeCursor({
          v: 1,
          campus,
          interest,
          titleKey: lastItem.title.trim().toLowerCase(),
          id: lastItem.id,
        })
        : null,
    };
  }

  async getSelectedCampus(): Promise<CampusSlug | null> {
    const stored = await this.storage.getItem(SELECTED_CAMPUS_KEY);
    if (isCampusSlug(stored)) {
      return stored;
    }
    if (stored !== null) {
      await this.storage.removeItem(SELECTED_CAMPUS_KEY);
    }
    return null;
  }

  async setSelectedCampus(campus: CampusSlug | null): Promise<void> {
    if (campus === null) {
      await this.storage.removeItem(SELECTED_CAMPUS_KEY);
      return;
    }
    if (!VALID_CAMPUSES.includes(campus)) {
      throw invalidSelectionFailure();
    }
    await this.storage.setItem(SELECTED_CAMPUS_KEY, campus);
  }
}
