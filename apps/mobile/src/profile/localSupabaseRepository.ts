import type { SupabaseClient } from '@supabase/supabase-js';

import { profileDeleteUnavailableFailure, profileUnavailableFailure, ProfileFailure } from '@/src/profile/errors';
import { parseMyProfile, validateProfileUpdate } from '@/src/profile/validation';
import type { MyProfile, ProfileRepository, ProfileUpdate } from '@/src/profile/types';

type RpcArguments = Record<string, unknown>;

function toDatabaseFields(fields: ProfileUpdate): RpcArguments {
  const safeFields = validateProfileUpdate(fields);
  const result: RpcArguments = {};
  if (safeFields.displayName !== undefined) result.display_name = safeFields.displayName;
  if (safeFields.campusSlug !== undefined) result.campus_slug = safeFields.campusSlug;
  if (safeFields.pronouns !== undefined) result.pronouns = safeFields.pronouns;
  if (safeFields.bio !== undefined) result.bio = safeFields.bio;
  if (safeFields.interestSlugs !== undefined) result.interest_slugs = [...safeFields.interestSlugs];
  if (safeFields.profileVisibility !== undefined) result.profile_visibility = safeFields.profileVisibility;
  if (safeFields.showCampus !== undefined) result.show_campus = safeFields.showCampus;
  if (safeFields.showInterests !== undefined) result.show_interests = safeFields.showInterests;
  if (safeFields.inAppNotifications?.campusUpdates !== undefined) {
    result.in_app_community_updates = safeFields.inAppNotifications.campusUpdates;
  }
  if (safeFields.inAppNotifications?.profileTips !== undefined) {
    result.in_app_profile_tips = safeFields.inAppNotifications.profileTips;
  }
  return result;
}

function isAuthError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error
    && (error as { code?: unknown }).code === '42501';
}

/** Authenticated RPC adapter; Postgres derives the owner from auth.uid() for every operation. */
export class LocalSupabaseProfileRepository implements ProfileRepository {
  readonly mode = 'local-supabase' as const;

  constructor(
    private readonly client: SupabaseClient,
    readonly configurationNotice: string | null = null,
    private readonly clearLocalSession: (() => Promise<void>) | null = null,
  ) {}

  async getMyProfile(): Promise<MyProfile> {
    try {
      const { data, error } = await this.client.rpc('get_my_profile');
      if (error) {
        if (isAuthError(error)) {
          throw new ProfileFailure('NOT_AUTHENTICATED', 'Sign in again to open your private profile.');
        }
        throw profileUnavailableFailure();
      }
      return parseMyProfile(data);
    } catch (error) {
      if (error instanceof ProfileFailure) {
        throw error;
      }
      throw profileUnavailableFailure();
    }
  }

  async updateMyProfile(fields: ProfileUpdate): Promise<MyProfile> {
    const p_fields = toDatabaseFields(fields);
    try {
      const { data, error } = await this.client.rpc('update_my_profile', { p_fields });
      if (error) {
        if (isAuthError(error)) {
          throw new ProfileFailure('NOT_AUTHENTICATED', 'Sign in again before saving your profile.');
        }
        throw profileUnavailableFailure();
      }
      return parseMyProfile(data);
    } catch (error) {
      if (error instanceof ProfileFailure) {
        throw error;
      }
      throw profileUnavailableFailure();
    }
  }

  async deleteMyAccount(): Promise<void> {
    try {
      // No account ID is accepted from the screen. The trusted Edge Function verifies the bearer session.
      const { data, error } = await this.client.functions.invoke('delete-my-account', { body: {} });
      if (error || !data || typeof data !== 'object' || (data as { deleted?: unknown }).deleted !== true) {
        throw profileDeleteUnavailableFailure();
      }
      if (this.clearLocalSession) await this.clearLocalSession();
    } catch (error) {
      if (error instanceof ProfileFailure) {
        throw error;
      }
      throw profileDeleteUnavailableFailure();
    }
  }
}
