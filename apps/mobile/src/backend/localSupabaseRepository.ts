import type { SupabaseClient } from '@supabase/supabase-js';

import {
  backendUnavailableFailure,
  BackendFailure,
  discoveryAuthorizationFailure,
  invalidCursorFailure,
  invalidSelectionFailure,
} from '@/src/backend/errors';
import type {
  BackendRepository,
  CampusOption,
  CampusSlug,
  CommunityDiscoveryItem,
  InterestOption,
  InterestSlug,
  Page,
} from '@/src/backend/types';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DEFAULT_DISCOVERY_PAGE_SIZE, SELECTED_CAMPUS_KEY } from '@/src/backend/catalogConstants';

const CAMPUS_SLUGS: readonly CampusSlug[] = ['bweyogerere', 'namugongo', 'lugazi'];
const INTEREST_SLUGS: readonly InterestSlug[] = [
  'reading',
  'music',
  'football',
  'art',
  'coding',
  'environment',
  'study-skills',
  'board-games',
];
const MAX_DISCOVERY_PAGE_SIZE = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BackendFailure('INVALID_DATA', 'The local catalogue has an unexpected format. Reset the local schema and try again.');
  }
  return value;
}

function toCampusSlug(value: unknown): CampusSlug {
  if (typeof value !== 'string' || !CAMPUS_SLUGS.includes(value as CampusSlug)) {
    throw new BackendFailure('INVALID_DATA', 'The local catalogue contains an unknown campus. Reset the local schema and try again.');
  }
  return value as CampusSlug;
}

function toInterestSlugs(value: unknown): InterestSlug[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string' && INTEREST_SLUGS.includes(item as InterestSlug))) {
    throw new BackendFailure('INVALID_DATA', 'The local catalogue contains an unknown interest. Reset the local schema and try again.');
  }
  return value as InterestSlug[];
}

function toInterestSlug(value: unknown): InterestSlug {
  const slugs = toInterestSlugs([value]);
  const slug = slugs[0];
  if (!slug) {
    throw new BackendFailure('INVALID_DATA', 'The local catalogue contains an unknown interest. Reset the local schema and try again.');
  }
  return slug;
}

function isCampusSlug(value: string | null): value is CampusSlug {
  return value !== null && CAMPUS_SLUGS.includes(value as CampusSlug);
}

function validatePageSize(pageSize: number): void {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_DISCOVERY_PAGE_SIZE) {
    throw invalidSelectionFailure();
  }
}

function toCommunityDiscoveryItem(value: unknown): CommunityDiscoveryItem {
  if (!isRecord(value) || value.kind !== 'group') {
    throw new BackendFailure('INVALID_DATA', 'The local discovery response has an unexpected format. Refresh and try again.');
  }

  // Deliberately project only public fields; unexpected server keys are never copied into the DTO.
  return {
    id: requiredString(value, 'id'),
    kind: 'group',
    campusSlug: toCampusSlug(value.campusSlug),
    title: requiredString(value, 'title'),
    summary: requiredString(value, 'summary'),
    interestSlugs: toInterestSlugs(value.interestSlugs),
  };
}

function toPage(value: unknown): Page<CommunityDiscoveryItem> {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    throw new BackendFailure('INVALID_DATA', 'The local discovery response has an unexpected format. Refresh and try again.');
  }
  const nextCursor = value.nextCursor;
  if (nextCursor !== null && typeof nextCursor !== 'string') {
    throw new BackendFailure('INVALID_DATA', 'The local discovery response has an unexpected page cursor. Refresh and try again.');
  }
  return {
    items: value.items.map(toCommunityDiscoveryItem),
    nextCursor,
  };
}

function mapDiscoveryError(error: unknown): BackendFailure {
  if (isRecord(error) && typeof error.code === 'string') {
    if (error.code === '42501') {
      const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
      return discoveryAuthorizationFailure(message.includes('not available for this account')
        ? 'FORBIDDEN'
        : 'NOT_AUTHENTICATED');
    }
    if (error.code === '22023') {
      const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
      return message.includes('cursor') ? invalidCursorFailure() : invalidSelectionFailure();
    }
  }
  return backendUnavailableFailure();
}

/** Reads a safe, filtered page through the SECURITY DEFINER discovery RPC, never a profile table scan. */
export class LocalSupabaseBackendRepository implements BackendRepository {
  readonly mode: 'local-supabase' | 'supabase';

  constructor(
    private readonly client: SupabaseClient,
    private readonly storage: KeyValueStorage,
    readonly configurationNotice: string | null = null,
    mode: 'local-supabase' | 'supabase' = 'local-supabase',
  ) { this.mode = mode; }

  async getCampuses(): Promise<CampusOption[]> {
    const { data, error } = await this.client.from('campuses').select('slug, label').order('label');
    if (error) {
      throw backendUnavailableFailure();
    }
    const dataValue: unknown = data;
    if (!Array.isArray(dataValue) || !dataValue.every(isRecord)) {
      throw new BackendFailure('INVALID_DATA', 'The local catalogue has an unexpected format. Reset the local schema and try again.');
    }
    return dataValue.map((row) => ({
      slug: toCampusSlug(row.slug),
      label: requiredString(row, 'label'),
    }));
  }

  async getInterests(): Promise<InterestOption[]> {
    const { data, error } = await this.client.from('interests').select('slug, label').order('label');
    if (error) {
      throw backendUnavailableFailure();
    }
    const dataValue: unknown = data;
    if (!Array.isArray(dataValue) || !dataValue.every(isRecord)) {
      throw new BackendFailure('INVALID_DATA', 'The local catalogue has an unexpected format. Reset the local schema and try again.');
    }
    return dataValue.map((row) => ({
      slug: toInterestSlug(row.slug),
      label: requiredString(row, 'label'),
    }));
  }

  async discoverCommunity(
    campus: CampusSlug | null,
    interest: InterestSlug | null,
    cursor: string | null,
    pageSize = DEFAULT_DISCOVERY_PAGE_SIZE,
  ): Promise<Page<CommunityDiscoveryItem>> {
    if (campus !== null && !CAMPUS_SLUGS.includes(campus)) {
      throw invalidSelectionFailure();
    }
    if (interest !== null && !INTEREST_SLUGS.includes(interest)) {
      throw invalidSelectionFailure();
    }
    validatePageSize(pageSize);
    if (cursor !== null && (cursor.length > 2048 || cursor.trim().length === 0)) {
      throw invalidCursorFailure();
    }

    const { data, error } = await this.client.rpc('discover_community', {
      p_campus: campus,
      p_interest: interest,
      p_cursor: cursor,
      p_page_size: pageSize,
    });
    if (error) {
      throw mapDiscoveryError(error);
    }
    const dataValue: unknown = data;
    return toPage(dataValue);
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
    if (!CAMPUS_SLUGS.includes(campus)) {
      throw invalidSelectionFailure();
    }
    await this.storage.setItem(SELECTED_CAMPUS_KEY, campus);
  }
}
