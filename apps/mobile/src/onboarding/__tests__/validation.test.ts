import { toPublicProfileDTO } from '@/src/onboarding/publicProfile';
import {
  createInitialOnboardingState,
  parseOnboardingState,
  validateOnboardingFields,
} from '@/src/onboarding/validation';
import { OnboardingFailure } from '@/src/onboarding/errors';
import { ONBOARDING_CONSENT_VERSION } from '@/src/onboarding/types';

describe('onboarding allow-lists and public DTO', () => {
  it('accepts only bounded, allow-listed profile and consent fields', () => {
    expect(validateOnboardingFields({
      displayName: '  Ayo Demo ',
      pronouns: 'they-them',
      bio: 'Synthetic profile.',
      interestSlugs: ['music', 'reading'],
      profileVisibility: 'restricted',
      consentState: 'accepted',
      consentVersion: ONBOARDING_CONSENT_VERSION,
      campusSlug: 'lugazi',
    })).toEqual({
      displayName: 'Ayo Demo',
      pronouns: 'they-them',
      bio: 'Synthetic profile.',
      interestSlugs: ['music', 'reading'],
      profileVisibility: 'restricted',
      consentState: 'accepted',
      consentVersion: ONBOARDING_CONSENT_VERSION,
      campusSlug: 'lugazi',
    });
  });

  it.each([
    ['age', 17],
    ['dateOfBirth', '2009-01-01'],
    ['campusRole', 'admin'],
    ['isVerified', true],
    ['verificationStatus', 'verified'],
    ['email', 'student@example.test'],
  ])('rejects client-supplied %s', (key, value) => {
    expect(() => validateOnboardingFields({ [key]: value })).toThrow(OnboardingFailure);
  });

  it('enforces display-name, bio, interest, campus, and visibility values', () => {
    expect(() => validateOnboardingFields({ displayName: '   ' })).toThrow('Display names must be 1–40 characters.');
    expect(() => validateOnboardingFields({ displayName: 'x'.repeat(41) })).toThrow('Display names must be 1–40 characters.');
    expect(() => validateOnboardingFields({ bio: 'x'.repeat(201) })).toThrow('Your short bio must be 200 characters or fewer.');
    expect(() => validateOnboardingFields({ interestSlugs: ['unknown'] })).toThrow('Choose only interests from the sample list.');
    expect(() => validateOnboardingFields({ interestSlugs: ['music', 'music'] })).toThrow('Each interest can be selected once.');
    expect(() => validateOnboardingFields({ campusSlug: 'unknown' })).toThrow('Choose one of the available sample campuses.');
    expect(() => validateOnboardingFields({ profileVisibility: 'everyone' })).toThrow('Choose one of the available privacy settings.');
  });

  it('keeps restricted profiles out of the public DTO', () => {
    expect(toPublicProfileDTO({
      ...createInitialOnboardingState(),
      isComplete: true,
      campusSlug: 'namugongo',
      displayName: 'Ayo Demo',
      profileVisibility: 'restricted',
    })).toBeNull();
  });

  it('emits only approved public fields and omits every private/account/safety field', () => {
    const profile = {
      ...createInitialOnboardingState(),
      step: 'welcome' as const,
      isComplete: true,
      campusSlug: 'namugongo' as const,
      consentState: 'accepted' as const,
      consentVersion: ONBOARDING_CONSENT_VERSION,
      displayName: 'Ayo Demo',
      pronouns: 'they-them' as const,
      bio: 'Synthetic only.',
      interestSlugs: ['music' as const],
      profileVisibility: 'campus' as const,
      showCampus: true,
      showInterests: true,
      verificationStatus: 'pending' as const,
    };
    const dto = toPublicProfileDTO(profile);

    expect(dto).toEqual({
      displayName: 'Ayo Demo',
      pronouns: 'they-them',
      bio: 'Synthetic only.',
      campusSlug: 'namugongo',
      interestSlugs: ['music'],
    });
    expect(Object.keys(dto ?? {}).sort()).toEqual([
      'bio',
      'campusSlug',
      'displayName',
      'interestSlugs',
      'pronouns',
    ]);
    expect(dto).not.toHaveProperty('email');
    expect(dto).not.toHaveProperty('consentVersion');
    expect(dto).not.toHaveProperty('verificationStatus');
    expect(dto).not.toHaveProperty('isVerified');
    expect(dto).not.toHaveProperty('userId');
  });

  it('keeps campus and interest fields hidden from the projection unless their own preferences are enabled', () => {
    const profile = {
      ...createInitialOnboardingState(),
      step: 'welcome' as const,
      isComplete: true,
      campusSlug: 'namugongo' as const,
      consentState: 'accepted' as const,
      consentVersion: ONBOARDING_CONSENT_VERSION,
      displayName: 'Ayo Demo',
      pronouns: null,
      bio: null,
      interestSlugs: ['music' as const],
      profileVisibility: 'campus' as const,
      verificationStatus: 'pending' as const,
    };

    expect(toPublicProfileDTO(profile)).toEqual({
      displayName: 'Ayo Demo',
      pronouns: null,
      bio: null,
    });
    expect(toPublicProfileDTO({ ...profile, showCampus: true, showInterests: true })).toEqual({
      displayName: 'Ayo Demo',
      pronouns: null,
      bio: null,
      campusSlug: 'namugongo',
      interestSlugs: ['music'],
    });
  });

  it('refuses an unexpected server verification state rather than trusting it', () => {
    expect(() => parseOnboardingState({
      ...createInitialOnboardingState(),
      verificationStatus: 'verified',
    })).toThrow('The saved onboarding data has an unexpected format.');
  });
});
