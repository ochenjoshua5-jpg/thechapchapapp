import { BackendFailure } from '@/src/backend/errors';
import { DEMO_CAMPUSES, DEMO_GROUPS, DEMO_INTERESTS, DEMO_MEMBERS } from '@/src/backend/demoData';
import type { BackendRepository, CampusSlug } from '@/src/backend/types';
import type { KeyValueStorage } from '@/src/auth/storage';

export const SELECTED_CAMPUS_KEY = 'chapchap.backend.selected-campus.v1';

const VALID_CAMPUSES: readonly CampusSlug[] = ['bweyogerere', 'namugongo', 'lugazi'];

function isCampusSlug(value: string | null): value is CampusSlug {
  return value !== null && VALID_CAMPUSES.includes(value as CampusSlug);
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

  async getGroups() {
    return DEMO_GROUPS.map((group) => ({ ...group, interestSlugs: [...group.interestSlugs] }));
  }

  async getFictionalMembers() {
    return DEMO_MEMBERS.map((member) => ({
      ...member,
      interestSlugs: [...member.interestSlugs],
      groupIds: [...member.groupIds],
    }));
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
      throw new BackendFailure('INVALID_SELECTION', 'Choose one of the available sample campuses.');
    }
    await this.storage.setItem(SELECTED_CAMPUS_KEY, campus);
  }
}
