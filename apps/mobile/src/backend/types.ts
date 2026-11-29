export type BackendMode = 'demo' | 'local-supabase' | 'unavailable';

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

export type CommunityGroup = {
  id: string;
  title: string;
  summary: string;
  campusSlug: CampusSlug;
  interestSlugs: InterestSlug[];
};

/** A sample card only; it is never an auth user or a real student profile. */
export type FictionalMember = {
  id: string;
  displayName: string;
  campusSlug: CampusSlug;
  interestSlugs: InterestSlug[];
  groupIds: string[];
  isFictional: true;
};

export type BackendRepository = {
  readonly mode: BackendMode;
  readonly configurationNotice: string | null;
  getCampuses(): Promise<CampusOption[]>;
  getInterests(): Promise<InterestOption[]>;
  getGroups(): Promise<CommunityGroup[]>;
  getFictionalMembers(): Promise<FictionalMember[]>;
  getSelectedCampus(): Promise<CampusSlug | null>;
  setSelectedCampus(campus: CampusSlug | null): Promise<void>;
};
