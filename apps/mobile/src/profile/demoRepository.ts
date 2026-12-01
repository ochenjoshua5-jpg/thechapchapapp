import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { SELECTED_CAMPUS_KEY } from '@/src/backend/catalogConstants';
import { DEMO_CHAT_STORAGE_KEY } from '@/src/chat/demoRepository';
import { DEMO_CONNECTIONS_STORAGE_KEY } from '@/src/connections/demoStorage';
import { DEMO_NOTIFICATIONS_STORAGE_KEY } from '@/src/notifications/demoData';
import { DEMO_ONBOARDING_KEY_PREFIX } from '@/src/onboarding/demoRepository';
import type { OnboardingRepository } from '@/src/onboarding/types';
import { ProfileFailure, profileDeleteUnavailableFailure } from '@/src/profile/errors';
import { mergeProfileUpdate, parseMyProfile } from '@/src/profile/validation';
import type { MyProfile, ProfileRepository, ProfileUpdate } from '@/src/profile/types';
import { DEMO_SAFETY_STORAGE_KEY } from '@/src/safety/demoRepository';
import { clearUgcComposerDraft } from '@/src/ugc/draftStorage';
import { DEMO_UGC_STORAGE_KEY } from '@/src/ugc/demoRepository';

export const DEMO_PROFILE_KEY_PREFIX = 'chapchap.profile.v1.';

/** The synthetic account's private profile/preferences stay on-device and never call the network. */
export class DemoProfileRepository implements ProfileRepository {
  readonly mode = 'demo' as const;

  constructor(
    private readonly storage: KeyValueStorage,
    private readonly onboardingRepository: OnboardingRepository,
    readonly configurationNotice: string | null = null,
    private readonly clearDemoUgcState: (() => Promise<void>) | null = null,
  ) {}

  async getMyProfile(): Promise<MyProfile> {
    const userId = await this.requireDemoSession();
    const onboarding = await this.onboardingRepository.getState(userId);
    const defaults = parseMyProfile({
      displayName: onboarding.displayName,
      campusSlug: onboarding.campusSlug,
      pronouns: onboarding.pronouns,
      bio: onboarding.bio,
      interestSlugs: onboarding.interestSlugs,
      profileVisibility: onboarding.profileVisibility,
      showCampus: false,
      showInterests: false,
      inAppNotifications: { campusUpdates: false, profileTips: false },
    });

    const key = this.profileKey(userId);
    const stored = await this.storage.getItem(key);
    if (stored === null) {
      return defaults;
    }

    try {
      const profile = parseMyProfile(JSON.parse(stored) as unknown);
      return profile;
    } catch {
      await this.storage.removeItem(key);
      return defaults;
    }
  }

  async updateMyProfile(fields: ProfileUpdate): Promise<MyProfile> {
    const userId = await this.requireDemoSession();
    const current = await this.getMyProfile();
    const next = mergeProfileUpdate(current, fields);
    await this.storage.setItem(this.profileKey(userId), JSON.stringify(this.toStoredProfile(next)));
    return next;
  }

  async deleteMyAccount(): Promise<void> {
    const userId = await this.requireDemoSession();
    try {
      await this.storage.removeItem(this.profileKey(userId));
      await this.storage.removeItem(`${DEMO_ONBOARDING_KEY_PREFIX}${userId}`);
      await this.storage.removeItem(SELECTED_CAMPUS_KEY);
      await this.storage.removeItem(DEMO_SAFETY_STORAGE_KEY);
      await this.storage.removeItem(DEMO_CONNECTIONS_STORAGE_KEY);
      await this.storage.removeItem(DEMO_CHAT_STORAGE_KEY);
      await this.storage.removeItem(DEMO_NOTIFICATIONS_STORAGE_KEY);
      await clearUgcComposerDraft(this.storage, userId);
      if (this.clearDemoUgcState) {
        await this.clearDemoUgcState();
      } else {
        await this.storage.removeItem(DEMO_UGC_STORAGE_KEY);
      }
      // Remove the session last so a failed cleanup cannot look like a completed deletion.
      await this.storage.removeItem(DEMO_SESSION_KEY);
    } catch {
      throw profileDeleteUnavailableFailure();
    }
  }

  private async requireDemoSession(): Promise<string> {
    try {
      const userId = await this.storage.getItem(DEMO_SESSION_KEY);
      if (userId !== DEMO_USER_ID) {
        throw new ProfileFailure('NOT_AUTHENTICATED', 'Sign in again to open your private profile.');
      }
      return userId;
    } catch (error) {
      if (error instanceof ProfileFailure) {
        throw error;
      }
      throw new ProfileFailure('UNAVAILABLE', 'Your local profile could not be opened. Try again.', true);
    }
  }

  private profileKey(userId: string): string {
    return `${DEMO_PROFILE_KEY_PREFIX}${userId}`;
  }

  private toStoredProfile(profile: MyProfile) {
    return {
      displayName: profile.displayName,
      campusSlug: profile.campusSlug,
      pronouns: profile.pronouns,
      bio: profile.bio,
      interestSlugs: [...profile.interestSlugs],
      profileVisibility: profile.profileVisibility,
      showCampus: profile.showCampus,
      showInterests: profile.showInterests,
      inAppNotifications: { ...profile.inAppNotifications },
    };
  }
}
