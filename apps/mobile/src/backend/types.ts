export type BackendMode = 'demo' | 'supabase' | 'local-supabase' | 'unavailable';

export type CampusSlug = 'bweyogerere' | 'namugongo' | 'lugazi';

export type InterestSlug =
  | 'reading'
  | 'music'
  | 'football'
  | 'art'
  | 'coding'
  | 'environment'
  | 'study-skills'
  | 'board-games';

export type CampusOption = {
  slug: CampusSlug;
  label: string;
};

export type InterestOption = {
  slug: InterestSlug;
  label: string;
};

/** Public discovery card: only approved, campus/community group fields are returned. */
export type CommunityDiscoveryItem = {
  id: string;
  kind: 'group';
  campusSlug: CampusSlug;
  title: string;
  summary: string;
  interestSlugs: InterestSlug[];
};

export type Page<T> = {
  items: T[];
  nextCursor: string | null;
};

export type BackendRepository = {
  readonly mode: BackendMode;
  readonly configurationNotice: string | null;
  getCampuses(): Promise<CampusOption[]>;
  getInterests(): Promise<InterestOption[]>;
  /**
   * Returns approved community groups only. The cursor is opaque and must be reused
   * with the same campus/interest filters. Page size is optional for bounded testing.
   */
  discoverCommunity(
    campus: CampusSlug | null,
    interest: InterestSlug | null,
    cursor: string | null,
    pageSize?: number,
  ): Promise<Page<CommunityDiscoveryItem>>;
  getSelectedCampus(): Promise<CampusSlug | null>;
  setSelectedCampus(campus: CampusSlug | null): Promise<void>;
};
