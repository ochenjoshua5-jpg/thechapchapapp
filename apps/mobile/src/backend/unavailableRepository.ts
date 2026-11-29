import { backendUnavailableFailure } from '@/src/backend/errors';
import type {
  BackendRepository,
  CampusOption,
  CampusSlug,
  CommunityDiscoveryItem,
  InterestOption,
  InterestSlug,
  Page,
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

  async discoverCommunity(
    _campus: CampusSlug | null,
    _interest: InterestSlug | null,
    _cursor: string | null,
    _pageSize?: number,
  ): Promise<Page<CommunityDiscoveryItem>> {
    throw backendUnavailableFailure();
  }

  async getSelectedCampus(): Promise<CampusSlug | null> {
    throw backendUnavailableFailure();
  }

  async setSelectedCampus(_campus: CampusSlug | null): Promise<void> {
    throw backendUnavailableFailure();
  }
}
