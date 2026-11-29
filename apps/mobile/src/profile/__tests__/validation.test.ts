import { ProfileFailure } from '@/src/profile/errors';
import {
  buildPrivateBadges,
  defaultProfile,
  mergeProfileUpdate,
  parseMyProfile,
  validateProfileUpdate,
} from '@/src/profile/validation';
import type { MyProfile } from '@/src/profile/types';

const validProfile: MyProfile = {
  displayName: 'Ayo Demo',
  campusSlug: 'bweyogerere',
  pronouns: 'they-them',
  bio: 'A synthetic profile.',
  interestSlugs: ['music', 'reading'],
  profileVisibility: 'restricted',
  showCampus: false,
  showInterests: false,
  inAppNotifications: { campusUpdates: false, profileTips: false },
  privateBadges: [],
};

describe('private profile field validation', () => {
  it('defaults visibility, profile-card details, and optional in-app preferences to private/off', () => {
    expect(defaultProfile()).toMatchObject({
      profileVisibility: 'restricted',
      showCampus: false,
      showInterests: false,
      inAppNotifications: { campusUpdates: false, profileTips: false },
      privateBadges: [],
    });
  });

  it('accepts and normalizes only allow-listed profile and preference fields', () => {
    expect(validateProfileUpdate({
      displayName: '  Ayo  ',
      campusSlug: 'lugazi',
      pronouns: null,
      bio: '  Hello there  ',
      interestSlugs: ['football', 'music'],
      profileVisibility: 'campus',
      showCampus: true,
      showInterests: true,
      inAppNotifications: { campusUpdates: true },
    })).toEqual({
      displayName: 'Ayo',
      campusSlug: 'lugazi',
      pronouns: null,
      bio: 'Hello there',
      interestSlugs: ['football', 'music'],
      profileVisibility: 'campus',
      showCampus: true,
      showInterests: true,
      inAppNotifications: { campusUpdates: true },
    });
  });

  it.each([
    { userId: 'another-user' },
    { email: 'person@example.test' },
    { age: 17 },
    { isVerified: true },
    { verificationStatus: 'verified' },
    { role: 'admin' },
    { onlineStatus: true },
    { profileVisitors: true },
  ])('rejects fields outside the profile allow-list: %p', (input) => {
    expect(() => validateProfileUpdate(input)).toThrow(ProfileFailure);
  });

  it('rejects unlisted campuses, duplicate interests, and invalid profile states', () => {
    expect(() => validateProfileUpdate({ campusSlug: 'kampala' })).toThrow(ProfileFailure);
    expect(() => validateProfileUpdate({ interestSlugs: ['music', 'music'] })).toThrow(ProfileFailure);
    expect(() => validateProfileUpdate({ profileVisibility: 'public' })).toThrow(ProfileFailure);
    expect(() => validateProfileUpdate({ displayName: '   ' })).toThrow(ProfileFailure);
  });

  it('rejects unrecognized server response keys rather than leaking them into the owner DTO', () => {
    expect(() => parseMyProfile({ ...validProfile, isVerified: true })).toThrow(ProfileFailure);
    expect(() => parseMyProfile({ ...validProfile, email: 'private@example.test' })).toThrow(ProfileFailure);
  });

  it('derives private, non-competitive milestones from profile content only', () => {
    const badges = buildPrivateBadges(validProfile);
    expect(badges.map(({ key }) => key)).toEqual(['your-story', 'curious-mind']);
    expect(JSON.stringify(badges)).not.toMatch(/rank|points|score|leaderboard/i);
    expect(mergeProfileUpdate(validProfile, { interestSlugs: [] }).privateBadges.map(({ key }) => key))
      .toEqual(['your-story']);
  });
});
