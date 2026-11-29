import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import type { OnboardingState, PronounChoice } from '@/src/onboarding/types';

/** Explicit projection; optional campus/interests remain hidden unless their own preference is enabled. */
export type PublicProfileDTO = {
  displayName: string;
  pronouns: PronounChoice | null;
  bio: string | null;
  campusSlug?: CampusSlug;
  interestSlugs?: InterestSlug[];
};

type PublicProfileSource = OnboardingState & Partial<{
  showCampus: boolean;
  showInterests: boolean;
}>;

/** Restricted/incomplete profiles have no public representation; the prototype exposes no query for this mapper. */
export function toPublicProfileDTO(profile: PublicProfileSource): PublicProfileDTO | null {
  if (!profile.isComplete || profile.profileVisibility !== 'campus' || !profile.campusSlug || !profile.displayName) {
    return null;
  }

  return {
    displayName: profile.displayName,
    pronouns: profile.pronouns,
    bio: profile.bio,
    ...(profile.showCampus === true ? { campusSlug: profile.campusSlug } : {}),
    ...(profile.showInterests === true ? { interestSlugs: [...profile.interestSlugs] } : {}),
  };
}
