import { backendUnavailableFailure } from '@/src/backend/errors';
import type {
  BackendRepository,
  CampusOption,
  CampusSlug,
  CommunityGroup,
  FictionalMember,
  InterestOption,
} from '@/src/backend/types';

export class UnavailableBackendRepository implements BackendRepository {
  readonly mode = 'unavailable' as const;

  constructor(readonly configurationNotice: string | null) {}

  async getCampuses(): Promise<CampusOption[]> {
    throw backendUnavailableFailure();
  }

  async getInterests(): Promise<InterestOption[]> {
    throw backendUnavailableFailure();
  }

  async getGroups(): Promise<CommunityGroup[]> {
    throw backendUnavailableFailure();
  }

  async getFictionalMembers(): Promise<FictionalMember[]> {
    throw backendUnavailableFailure();
  }

  async getSelectedCampus(): Promise<CampusSlug | null> {
    throw backendUnavailableFailure();
  }

  async setSelectedCampus(_campus: CampusSlug | null): Promise<void> {
    throw backendUnavailableFailure();
  }
}
