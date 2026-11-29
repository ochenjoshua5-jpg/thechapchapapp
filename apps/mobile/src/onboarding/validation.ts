import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import {
  ONBOARDING_CONSENT_VERSION,
  ONBOARDING_STEPS,
  type ConsentState,
  type OnboardingFields,
  type OnboardingState,
  type OnboardingStep,
  type ProfileVisibility,
  type PronounChoice,
} from '@/src/onboarding/types';
import { OnboardingFailure } from '@/src/onboarding/errors';

const CAMPUS_SLUGS: readonly CampusSlug[] = ['bweyogerere', 'namugongo', 'lugazi'];
const INTEREST_SLUGS: readonly InterestSlug[] = [
  'reading',
  'music',
  'football',
  'art',
  'coding',
  'environment',
  'study-skills',
  'board-games',
];
const PRONOUN_CHOICES: readonly PronounChoice[] = ['he-him', 'she-her', 'they-them'];
const PROFILE_VISIBILITIES: readonly ProfileVisibility[] = ['restricted', 'campus'];
const FIELD_KEYS = new Set([
  'campusSlug',
  'consentState',
  'consentVersion',
  'displayName',
  'pronouns',
  'bio',
  'interestSlugs',
  'profileVisibility',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(message: string): never {
  throw new OnboardingFailure('INVALID_DATA', message);
}

export function isOnboardingStep(value: unknown): value is OnboardingStep {
  return typeof value === 'string' && ONBOARDING_STEPS.includes(value as OnboardingStep);
}

export function isCampusSlug(value: unknown): value is CampusSlug {
  return typeof value === 'string' && CAMPUS_SLUGS.includes(value as CampusSlug);
}

export function isInterestSlug(value: unknown): value is InterestSlug {
  return typeof value === 'string' && INTEREST_SLUGS.includes(value as InterestSlug);
}

export function createInitialOnboardingState(): OnboardingState {
  return {
    step: 'campus',
    isComplete: false,
    campusSlug: null,
    consentState: 'pending',
    consentVersion: null,
    displayName: null,
    pronouns: null,
    bio: null,
    interestSlugs: [],
    profileVisibility: 'restricted',
    verificationStatus: 'pending',
  };
}

/** Runtime allow-listing is repeated in SQL; compile-time types alone are not a security boundary. */
export function validateOnboardingFields(value: unknown): OnboardingFields {
  if (!isRecord(value)) {
    invalid('Check your onboarding details and try again.');
  }

  for (const key of Object.keys(value)) {
    if (!FIELD_KEYS.has(key)) {
      invalid('That onboarding field is not supported.');
    }
  }

  const fields: OnboardingFields = {};
  for (const [key, fieldValue] of Object.entries(value)) {
    if (fieldValue === undefined) {
      continue;
    }

    switch (key) {
      case 'campusSlug':
        if (!isCampusSlug(fieldValue)) {
          invalid('Choose one of the available sample campuses.');
        }
        fields.campusSlug = fieldValue;
        break;
      case 'consentState':
        if (fieldValue !== 'accepted') {
          invalid('Review the onboarding notice before continuing.');
        }
        fields.consentState = 'accepted';
        break;
      case 'consentVersion':
        if (fieldValue !== ONBOARDING_CONSENT_VERSION) {
          invalid('The onboarding notice has changed. Review it again before continuing.');
        }
        fields.consentVersion = ONBOARDING_CONSENT_VERSION;
        break;
      case 'displayName': {
        if (typeof fieldValue !== 'string') {
          invalid('Enter a display name.');
        }
        const displayName = fieldValue.trim();
        if (displayName.length < 1 || displayName.length > 40 || /[\u0000-\u001f\u007f]/u.test(displayName)) {
          invalid('Display names must be 1–40 characters.');
        }
        fields.displayName = displayName;
        break;
      }
      case 'pronouns':
        if (fieldValue !== null && !(typeof fieldValue === 'string' && PRONOUN_CHOICES.includes(fieldValue as PronounChoice))) {
          invalid('Choose one of the listed pronoun options, or leave it blank.');
        }
        fields.pronouns = fieldValue as PronounChoice | null;
        break;
      case 'bio':
        if (fieldValue !== null && (typeof fieldValue !== 'string' || fieldValue.length > 200)) {
          invalid('Your short bio must be 200 characters or fewer.');
        }
        fields.bio = fieldValue as string | null;
        break;
      case 'interestSlugs':
        if (!Array.isArray(fieldValue) || fieldValue.length > INTEREST_SLUGS.length || !fieldValue.every(isInterestSlug)) {
          invalid('Choose only interests from the sample list.');
        }
        if (new Set(fieldValue).size !== fieldValue.length) {
          invalid('Each interest can be selected once.');
        }
        fields.interestSlugs = [...fieldValue];
        break;
      case 'profileVisibility':
        if (typeof fieldValue !== 'string' || !PROFILE_VISIBILITIES.includes(fieldValue as ProfileVisibility)) {
          invalid('Choose one of the available privacy settings.');
        }
        fields.profileVisibility = fieldValue as ProfileVisibility;
        break;
      default:
        invalid('That onboarding field is not supported.');
    }
  }

  if (('consentState' in fields) !== ('consentVersion' in fields)) {
    invalid('Consent state and notice version must be saved together.');
  }

  return fields;
}

export function applyOnboardingFields(state: OnboardingState, fields: OnboardingFields): OnboardingState {
  const safeFields = validateOnboardingFields(fields);
  return {
    ...state,
    ...safeFields,
    interestSlugs: safeFields.interestSlugs ? [...safeFields.interestSlugs] : [...state.interestSlugs],
    verificationStatus: 'pending',
  };
}

export function assertCanSaveOnboardingStep(step: OnboardingStep, state: OnboardingState): void {
  if (state.isComplete) {
    throw new OnboardingFailure('NOT_READY', 'This onboarding profile is already complete.');
  }
  if (step !== 'campus' && !state.campusSlug) {
    throw new OnboardingFailure('NOT_READY', 'Choose a campus before continuing.');
  }
  if (['profile', 'interests', 'privacy', 'welcome'].includes(step)
    && (state.consentState !== 'accepted' || state.consentVersion !== ONBOARDING_CONSENT_VERSION)) {
    throw new OnboardingFailure('NOT_READY', 'Review the onboarding notice before continuing.');
  }
  if (['interests', 'privacy', 'welcome'].includes(step) && !state.displayName?.trim()) {
    throw new OnboardingFailure('NOT_READY', 'Add a display name before continuing.');
  }
}

export function assertCanCompleteOnboarding(state: OnboardingState): void {
  if (state.isComplete) {
    return;
  }
  if (state.step !== 'welcome'
    || !state.campusSlug
    || state.consentState !== 'accepted'
    || state.consentVersion !== ONBOARDING_CONSENT_VERSION
    || !state.displayName?.trim()) {
    throw new OnboardingFailure('NOT_READY', 'Finish the required onboarding steps before continuing.');
  }
}

/** Rejects unexpected database/local values and returns only the allow-listed private DTO. */
export function parseOnboardingState(value: unknown): OnboardingState {
  if (!isRecord(value)
    || !isOnboardingStep(value.step)
    || typeof value.isComplete !== 'boolean'
    || !(value.campusSlug === null || isCampusSlug(value.campusSlug))
    || !(value.consentState === 'pending' || value.consentState === 'accepted')
    || !(value.consentVersion === null || typeof value.consentVersion === 'string')
    || !(value.displayName === null || typeof value.displayName === 'string')
    || !(value.pronouns === null || typeof value.pronouns === 'string' && PRONOUN_CHOICES.includes(value.pronouns as PronounChoice))
    || !(value.bio === null || typeof value.bio === 'string')
    || !Array.isArray(value.interestSlugs)
    || !value.interestSlugs.every(isInterestSlug)
    || !(value.profileVisibility === 'restricted' || value.profileVisibility === 'campus')
    || value.verificationStatus !== 'pending') {
    throw new OnboardingFailure('INVALID_DATA', 'The saved onboarding data has an unexpected format.');
  }

  if ((value.consentState === 'accepted' && value.consentVersion !== ONBOARDING_CONSENT_VERSION)
    || (value.consentState === 'pending' && value.consentVersion !== null)) {
    throw new OnboardingFailure('INVALID_DATA', 'The saved consent notice state is not supported.');
  }

  const fields = validateOnboardingFields({
    ...(value.displayName === null ? {} : { displayName: value.displayName }),
    ...(value.pronouns === null ? {} : { pronouns: value.pronouns }),
    ...(value.bio === null ? {} : { bio: value.bio }),
    interestSlugs: value.interestSlugs,
    profileVisibility: value.profileVisibility,
  });

  const state: OnboardingState = {
    step: value.step,
    isComplete: value.isComplete,
    campusSlug: value.campusSlug,
    consentState: value.consentState as ConsentState,
    consentVersion: value.consentVersion,
    displayName: fields.displayName ?? null,
    pronouns: fields.pronouns ?? null,
    bio: fields.bio ?? null,
    interestSlugs: fields.interestSlugs ?? [],
    profileVisibility: fields.profileVisibility ?? 'restricted',
    verificationStatus: 'pending',
  };

  if (state.isComplete) {
    if (state.step !== 'welcome'
      || !state.campusSlug
      || state.consentState !== 'accepted'
      || state.consentVersion !== ONBOARDING_CONSENT_VERSION
      || !state.displayName) {
      throw new OnboardingFailure('INVALID_DATA', 'The saved onboarding state is inconsistent.');
    }
  } else {
    try {
      assertCanSaveOnboardingStep(state.step, state);
    } catch {
      throw new OnboardingFailure('INVALID_DATA', 'The saved onboarding state is inconsistent.');
    }
  }

  return state;
}
