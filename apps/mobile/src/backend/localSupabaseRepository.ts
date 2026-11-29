import type { SupabaseClient } from '@supabase/supabase-js';

import { backendUnavailableFailure, BackendFailure } from '@/src/backend/errors';
import type {
  BackendRepository,
  CampusOption,
  CampusSlug,
  CommunityGroup,
  FictionalMember,
  InterestOption,
  InterestSlug,
} from '@/src/backend/types';
import type { KeyValueStorage } from '@/src/auth/storage';
import { SELECTED_CAMPUS_KEY } from '@/src/backend/demoRepository';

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toRows(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value) || !value.every(isRecord)) {
    throw new BackendFailure('INVALID_DATA', 'The local catalogue has an unexpected format. Reset the local schema and try again.');
  }
  return value;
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

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new BackendFailure('INVALID_DATA', 'The local catalogue has an unexpected format. Reset the local schema and try again.');
  }
  return value;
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

/** Reads only the versioned, read-only synthetic catalogue; it never queries auth.users or profiles. */
export class LocalSupabaseBackendRepository implements BackendRepository {
  readonly mode = 'local-supabase' as const;

  constructor(
    private readonly client: SupabaseClient,
    private readonly storage: KeyValueStorage,
    readonly configurationNotice: string | null = null,
  ) {}

  async getCampuses(): Promise<CampusOption[]> {
    const { data, error } = await this.client.from('campuses').select('slug, label').order('label');
    if (error) {
      throw backendUnavailableFailure();
    }
    const dataValue: unknown = data;
    return toRows(dataValue).map((row) => ({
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
    return toRows(dataValue).map((row) => ({
      slug: toInterestSlug(row.slug),
      label: requiredString(row, 'label'),
    }));
  }

  async getGroups(): Promise<CommunityGroup[]> {
    const { data, error } = await this.client
      .from('community_groups')
      .select('id, title, summary, campus_slug, interest_slugs')
      .order('title');
    if (error) {
      throw backendUnavailableFailure();
    }
    const dataValue: unknown = data;
    return toRows(dataValue).map((row) => ({
      id: requiredString(row, 'id'),
      title: requiredString(row, 'title'),
      summary: requiredString(row, 'summary'),
      campusSlug: toCampusSlug(row.campus_slug),
      interestSlugs: toInterestSlugs(row.interest_slugs),
    }));
  }

  async getFictionalMembers(): Promise<FictionalMember[]> {
    const { data, error } = await this.client
      .from('demo_members')
      .select('id, display_name, campus_slug, interest_slugs, group_ids, is_fictional')
      .order('display_name');
    if (error) {
      throw backendUnavailableFailure();
    }
    const dataValue: unknown = data;
    return toRows(dataValue).map((row) => {
      if (row.is_fictional !== true) {
        throw new BackendFailure('INVALID_DATA', 'The local catalogue contains a non-fictional member. Reset the local schema and try again.');
      }
      return {
        id: requiredString(row, 'id'),
        displayName: requiredString(row, 'display_name'),
        campusSlug: toCampusSlug(row.campus_slug),
        interestSlugs: toInterestSlugs(row.interest_slugs),
        groupIds: toStringArray(row.group_ids),
        isFictional: true,
      };
    });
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
      throw new BackendFailure('INVALID_SELECTION', 'Choose one of the available sample campuses.');
    }
    await this.storage.setItem(SELECTED_CAMPUS_KEY, campus);
  }
}
