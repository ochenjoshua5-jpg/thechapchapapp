import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import type { ProfileVisibility, PronounChoice } from '@/src/onboarding/types';

export type InAppNotificationPreferences = {
  campusUpdates: boolean;
  profileTips: boolean;
};

export type PrivateBadgeKey = 'your-story' | 'curious-mind';

/** Personal milestones are derived for the owner screen only; they carry no score or rank. */
export type PrivateBadge = {
  key: PrivateBadgeKey;
  title: string;
  description: string;
};

export type MyProfile = {
  displayName: string | null;
  campusSlug: CampusSlug | null;
  pronouns: PronounChoice | null;
  bio: string | null;
  interestSlugs: InterestSlug[];
  profileVisibility: ProfileVisibility;
  showCampus: boolean;
  showInterests: boolean;
  inAppNotifications: InAppNotificationPreferences;
  privateBadges: PrivateBadge[];
};

/** Only these profile and preference fields may be sent to the update boundary. */
export type ProfileUpdate = Partial<{
  displayName: string;
  campusSlug: CampusSlug;
  pronouns: PronounChoice | null;
  bio: string | null;
  interestSlugs: InterestSlug[];
  profileVisibility: ProfileVisibility;
  showCampus: boolean;
  showInterests: boolean;
  inAppNotifications: Partial<InAppNotificationPreferences>;
}>;

export type ProfileRepositoryMode = 'demo' | 'local-supabase' | 'unavailable';

export type ProfileRepository = {
  readonly mode: ProfileRepositoryMode;
  readonly configurationNotice: string | null;
  /** The active session determines the owner; callers never choose a user ID. */
  getMyProfile(): Promise<MyProfile>;
  updateMyProfile(fields: ProfileUpdate): Promise<MyProfile>;
  /** Deletes the active account through its local-only or trusted server adapter. */
  deleteMyAccount(): Promise<void>;
};
