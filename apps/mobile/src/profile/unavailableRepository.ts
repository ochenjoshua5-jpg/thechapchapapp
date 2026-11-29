import { ProfileFailure, profileUnavailableFailure, profileDeleteUnavailableFailure } from '@/src/profile/errors';
import type { ProfileRepository, MyProfile, ProfileUpdate } from '@/src/profile/types';

export class UnavailableProfileRepository implements ProfileRepository {
  readonly mode = 'unavailable' as const;

  constructor(readonly configurationNotice: string | null) {}

  async getMyProfile(): Promise<MyProfile> {
    throw profileUnavailableFailure();
  }

  async updateMyProfile(_fields: ProfileUpdate): Promise<MyProfile> {
    throw profileUnavailableFailure();
  }

  async deleteMyAccount(): Promise<void> {
    throw new ProfileFailure('DELETE_UNAVAILABLE', profileDeleteUnavailableFailure().message, true);
  }
}
