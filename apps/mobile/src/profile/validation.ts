import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import { ProfileFailure } from '@/src/profile/errors';
import type {
  InAppNotificationPreferences,
  MyProfile,
  PrivateBadge,
  PrivateBadgeKey,
  ProfileUpdate,
} from '@/src/profile/types';
import type { ProfileVisibility, PronounChoice } from '@/src/onboarding/types';

const CAMPUS_SLUGS: readonly CampusSlug[] = ['bweyogerere', 'namugongo', 'lugazi'];
const INTEREST_SLUGS: readonly InterestSlug[] = [
  'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games',
];
const PRONOUN_CHOICES: readonly PronounChoice[] = ['he-him', 'she-her', 'they-them'];
const VISIBILITIES: readonly ProfileVisibility[] = ['restricted', 'campus'];
const UPDATE_KEYS = new Set([
  'displayName',
  'campusSlug',
  'pronouns',
  'bio',
  'interestSlugs',
  'profileVisibility',
  'showCampus',
  'showInterests',
  'inAppNotifications',
]);
const NOTIFICATION_KEYS = new Set(['campusUpdates', 'profileTips']);
const PROFILE_KEYS = new Set([
  'displayName',
  'campusSlug',
  'pronouns',
  'bio',
  'interestSlugs',
  'profileVisibility',
  'showCampus',
  'showInterests',
  'inAppNotifications',
]);

const PRIVATE_BADGE_CATALOG: Record<PrivateBadgeKey, PrivateBadge> = {
  'your-story': {
    key: 'your-story',
    title: 'Your story',
    description: 'You added a little about yourself.',
  },
  'curious-mind': {
    key: 'curious-mind',
    title: 'Curious mind',
    description: 'You picked interests that feel like you.',
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(message: string): never {
  throw new ProfileFailure('INVALID_DATA', message);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: Set<string>, message: string): void {
  if (Object.keys(value).some((key) => !allowed.has(key))) {
    invalid(message);
  }
}

function isCampusSlug(value: unknown): value is CampusSlug {
  return typeof value === 'string' && CAMPUS_SLUGS.includes(value as CampusSlug);
}

function isInterestSlug(value: unknown): value is InterestSlug {
  return typeof value === 'string' && INTEREST_SLUGS.includes(value as InterestSlug);
}

function parseDisplayName(value: unknown, nullable: boolean): string | null {
  if (nullable && value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    invalid('Enter a display name using 1–40 characters.');
  }
  const displayName = value.trim();
  if (displayName.length < 1 || displayName.length > 40 || /[\u0000-\u001f\u007f]/u.test(displayName)) {
    invalid('Display names must be 1–40 characters.');
  }
  return displayName;
}

function parsePronouns(value: unknown): PronounChoice | null {
  if (value === null) {
    return null;
  }
  if (typeof value !== 'string' || !PRONOUN_CHOICES.includes(value as PronounChoice)) {
    invalid('Choose one of the listed pronoun options, or leave it blank.');
  }
  return value as PronounChoice;
}

function parseBio(value: unknown): string | null {
  if (value === null) {
    return null;
  }
  if (typeof value !== 'string' || value.length > 200 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) {
    invalid('Your short bio must be 200 characters or fewer.');
  }
  const bio = value.trim();
  return bio.length === 0 ? null : bio;
}

function parseInterestSlugs(value: unknown): InterestSlug[] {
  if (!Array.isArray(value) || value.length > INTEREST_SLUGS.length || !value.every(isInterestSlug)) {
    invalid('Choose only interests from the sample list.');
  }
  if (new Set(value).size !== value.length) {
    invalid('Each interest can be selected once.');
  }
  return [...value];
}

function parseProfileVisibility(value: unknown): ProfileVisibility {
  if (typeof value !== 'string' || !VISIBILITIES.includes(value as ProfileVisibility)) {
    invalid('Choose a valid profile visibility setting.');
  }
  return value as ProfileVisibility;
}

function parseBoolean(value: unknown, message: string): boolean {
  if (typeof value !== 'boolean') {
    invalid(message);
  }
  return value;
}

function parseNotificationPreferences(value: unknown): InAppNotificationPreferences {
  if (!isRecord(value)) {
    invalid('Your in-app notification preferences have an unexpected format.');
  }
  hasOnlyKeys(value, NOTIFICATION_KEYS, 'That notification preference is not supported.');
  if (!('campusUpdates' in value) || !('profileTips' in value)) {
    invalid('Your in-app notification preferences are incomplete.');
  }
  return {
    campusUpdates: parseBoolean(value.campusUpdates, 'Choose whether to receive optional campus updates.'),
    profileTips: parseBoolean(value.profileTips, 'Choose whether to receive optional profile tips.'),
  };
}

/** Runtime validation mirrors the database allow-list; TypeScript types are not a trust boundary. */
export function validateProfileUpdate(value: unknown): ProfileUpdate {
  if (!isRecord(value)) {
    invalid('Check your profile changes and try again.');
  }
  hasOnlyKeys(value, UPDATE_KEYS, 'That profile field is not supported.');
  if (Object.keys(value).length === 0) {
    invalid('Make at least one profile or preference change before saving.');
  }

  const fields: ProfileUpdate = {};
  for (const [key, fieldValue] of Object.entries(value)) {
    if (fieldValue === undefined) {
      continue;
    }
    switch (key) {
      case 'displayName':
        fields.displayName = parseDisplayName(fieldValue, false) ?? undefined;
        break;
      case 'campusSlug':
        if (!isCampusSlug(fieldValue)) {
          invalid('Choose one of the available sample campuses.');
        }
        fields.campusSlug = fieldValue;
        break;
      case 'pronouns':
        fields.pronouns = parsePronouns(fieldValue);
        break;
      case 'bio':
        fields.bio = parseBio(fieldValue);
        break;
      case 'interestSlugs':
        fields.interestSlugs = parseInterestSlugs(fieldValue);
        break;
      case 'profileVisibility':
        fields.profileVisibility = parseProfileVisibility(fieldValue);
        break;
      case 'showCampus':
        fields.showCampus = parseBoolean(fieldValue, 'Choose whether your campus can appear on your card.');
        break;
      case 'showInterests':
        fields.showInterests = parseBoolean(fieldValue, 'Choose whether your interests can appear on your card.');
        break;
      case 'inAppNotifications': {
        if (!isRecord(fieldValue)) {
          invalid('Check your in-app notification preferences and try again.');
        }
        hasOnlyKeys(fieldValue, NOTIFICATION_KEYS, 'That notification preference is not supported.');
        if (Object.keys(fieldValue).length === 0) {
          invalid('Choose at least one notification preference to save.');
        }
        const preferences: Partial<InAppNotificationPreferences> = {};
        for (const [preference, enabled] of Object.entries(fieldValue)) {
          if (preference === 'campusUpdates') {
            preferences.campusUpdates = parseBoolean(enabled, 'Choose whether to receive optional campus updates.');
          } else if (preference === 'profileTips') {
            preferences.profileTips = parseBoolean(enabled, 'Choose whether to receive optional profile tips.');
          }
        }
        fields.inAppNotifications = preferences;
        break;
      }
      default:
        invalid('That profile field is not supported.');
    }
  }

  if (Object.keys(fields).length === 0) {
    invalid('Make at least one profile or preference change before saving.');
  }
  return fields;
}

export function defaultProfile(): MyProfile {
  return {
    displayName: null,
    campusSlug: null,
    pronouns: null,
    bio: null,
    interestSlugs: [],
    profileVisibility: 'restricted',
    showCampus: false,
    showInterests: false,
    inAppNotifications: {
      campusUpdates: false,
      profileTips: false,
    },
    privateBadges: [],
  };
}

export function buildPrivateBadges(profile: Pick<MyProfile, 'bio' | 'interestSlugs'>): PrivateBadge[] {
  const earnedKeys: PrivateBadgeKey[] = [];
  if (profile.bio?.trim()) {
    earnedKeys.push('your-story');
  }
  if (profile.interestSlugs.length > 0) {
    earnedKeys.push('curious-mind');
  }
  return earnedKeys.map((key) => ({ ...PRIVATE_BADGE_CATALOG[key] }));
}

/** Parses only owner-profile fields; any private/auth field outside this DTO is rejected. */
export function parseMyProfile(value: unknown): MyProfile {
  if (!isRecord(value)) {
    invalid('Your private profile has an unexpected format.');
  }
  hasOnlyKeys(value, PROFILE_KEYS, 'The private profile contains an unsupported field.');
  for (const key of PROFILE_KEYS) {
    if (!(key in value)) {
      invalid('Your private profile is incomplete.');
    }
  }

  const displayName = parseDisplayName(value.displayName, true);
  const campusSlug = value.campusSlug === null
    ? null
    : isCampusSlug(value.campusSlug) ? value.campusSlug : invalid('Your saved campus is not supported.');
  const profile: MyProfile = {
    displayName,
    campusSlug,
    pronouns: parsePronouns(value.pronouns),
    bio: parseBio(value.bio),
    interestSlugs: parseInterestSlugs(value.interestSlugs),
    profileVisibility: parseProfileVisibility(value.profileVisibility),
    showCampus: parseBoolean(value.showCampus, 'Your saved campus visibility setting is invalid.'),
    showInterests: parseBoolean(value.showInterests, 'Your saved interest visibility setting is invalid.'),
    inAppNotifications: parseNotificationPreferences(value.inAppNotifications),
    privateBadges: [],
  };
  profile.privateBadges = buildPrivateBadges(profile);
  return profile;
}

export function mergeProfileUpdate(profile: MyProfile, value: unknown): MyProfile {
  const fields = validateProfileUpdate(value);
  const next: MyProfile = {
    ...profile,
    ...fields,
    interestSlugs: fields.interestSlugs ? [...fields.interestSlugs] : [...profile.interestSlugs],
    inAppNotifications: {
      ...profile.inAppNotifications,
      ...fields.inAppNotifications,
    },
    privateBadges: [],
  };
  next.privateBadges = buildPrivateBadges(next);
  return next;
}
