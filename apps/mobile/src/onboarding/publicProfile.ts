import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import type { OnboardingState, PronounChoice } from '@/src/onboarding/types';

/** Explicit public allow-list: account IDs, consent, visibility, and verification never cross this DTO. */
export type PublicProfileDTO = {
  displayName: string;
  pronouns: PronounChoice | null;
  bio: string | null;
  campusSlug: CampusSlug;
  interestSlugs: InterestSlug[];
};

/** Restricted profiles have no public representation. No public profile query is enabled by this prototype. */
export function toPublicProfileDTO(profile: OnboardingState): PublicProfileDTO | null {
  if (!profile.isComplete || profile.profileVisibility !== 'campus' || !profile.campusSlug || !profile.displayName) {
    return null;
  }

  return {
    displayName: profile.displayName,
    pronouns: profile.pronouns,
    bio: profile.bio,
    campusSlug: profile.campusSlug,
    interestSlugs: [...profile.interestSlugs],
  };
}
