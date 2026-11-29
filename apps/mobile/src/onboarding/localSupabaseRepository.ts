import type { SupabaseClient } from '@supabase/supabase-js';

import { OnboardingFailure, onboardingUnavailableFailure } from '@/src/onboarding/errors';
import { parseOnboardingState, validateOnboardingFields, isOnboardingStep } from '@/src/onboarding/validation';
import {
  ONBOARDING_CONSENT_VERSION,
  type OnboardingFields,
  type OnboardingRepository,
  type OnboardingState,
  type SaveOnboardingStepInput,
} from '@/src/onboarding/types';

type RpcArguments = Record<string, unknown>;

function toDatabaseFields(fields: OnboardingFields): RpcArguments {
  const safeFields = validateOnboardingFields(fields);
  const result: RpcArguments = {};
  if (safeFields.campusSlug !== undefined) result.campus_slug = safeFields.campusSlug;
  if (safeFields.consentState !== undefined) result.consent_state = safeFields.consentState;
  if (safeFields.consentVersion !== undefined) result.consent_version = ONBOARDING_CONSENT_VERSION;
  if (safeFields.displayName !== undefined) result.display_name = safeFields.displayName;
  if (safeFields.pronouns !== undefined) result.pronouns = safeFields.pronouns;
  if (safeFields.bio !== undefined) result.bio = safeFields.bio;
  if (safeFields.interestSlugs !== undefined) result.interest_slugs = [...safeFields.interestSlugs];
  if (safeFields.profileVisibility !== undefined) result.profile_visibility = safeFields.profileVisibility;
  return result;
}

function safeRpcFailure(error: unknown): OnboardingFailure {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (code === '22023' || code === '23514' || code === '23503') {
      return new OnboardingFailure('INVALID_DATA', 'One or more onboarding fields are not allowed. Check them and try again.');
    }
    if (code === 'P0001' || code === 'P0002') {
      return new OnboardingFailure('NOT_READY', 'Finish the required onboarding steps before continuing.');
    }
  }
  return onboardingUnavailableFailure();
}

/** Authenticated RPC adapter. Every function derives identity from auth.uid(); no user ID is sent to SQL. */
export class LocalSupabaseOnboardingRepository implements OnboardingRepository {
  readonly mode = 'local-supabase' as const;

  constructor(
    private readonly client: SupabaseClient,
    readonly configurationNotice: string | null = null,
  ) {}

  async getState(_userId: string): Promise<OnboardingState> {
    return this.invoke('get_my_onboarding_state');
  }

  async saveStep(_userId: string, input: SaveOnboardingStepInput): Promise<OnboardingState> {
    if (!input || !isOnboardingStep(input.nextStep)) {
      throw new OnboardingFailure('INVALID_DATA', 'Choose a valid onboarding step.');
    }
    const p_fields = toDatabaseFields(input.fields);
    return this.invoke('save_my_onboarding_step', { p_step: input.nextStep, p_fields });
  }

  async complete(_userId: string): Promise<OnboardingState> {
    return this.invoke('complete_my_onboarding');
  }

  private async invoke(functionName: string, args?: RpcArguments): Promise<OnboardingState> {
    try {
      const result = args === undefined
        ? await this.client.rpc(functionName)
        : await this.client.rpc(functionName, args);
      if (result.error) {
        throw safeRpcFailure(result.error);
      }
      return parseOnboardingState(result.data);
    } catch (error) {
      if (error instanceof OnboardingFailure) {
        throw error;
      }
      throw onboardingUnavailableFailure();
    }
  }
}
