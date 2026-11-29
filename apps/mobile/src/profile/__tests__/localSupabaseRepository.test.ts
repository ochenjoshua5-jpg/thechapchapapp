import type { SupabaseClient } from '@supabase/supabase-js';

import { ProfileFailure } from '@/src/profile/errors';
import { LocalSupabaseProfileRepository } from '@/src/profile/localSupabaseRepository';

const serverProfile = {
  displayName: 'Ayo Demo',
  campusSlug: 'namugongo',
  pronouns: 'they-them',
  bio: 'Synthetic profile.',
  interestSlugs: ['music'],
  profileVisibility: 'restricted',
  showCampus: false,
  showInterests: false,
  inAppNotifications: { campusUpdates: false, profileTips: false },
};

function makeClient(data: unknown = serverProfile, error: unknown = null) {
  const rpc = jest.fn().mockResolvedValue({ data, error });
  const invoke = jest.fn().mockResolvedValue({ data: { deleted: true }, error: null });
  const client = { rpc, functions: { invoke } } as unknown as SupabaseClient;
  return { client, rpc, invoke };
}

describe('local Supabase profile boundary', () => {
  it('loads the current user profile from an RPC with no caller-supplied identity', async () => {
    const { client, rpc } = makeClient();
    const repository = new LocalSupabaseProfileRepository(client);

    await expect(repository.getMyProfile()).resolves.toMatchObject({
      displayName: 'Ayo Demo',
      campusSlug: 'namugongo',
      profileVisibility: 'restricted',
      inAppNotifications: { campusUpdates: false, profileTips: false },
      privateBadges: [{ key: 'your-story' }, { key: 'curious-mind' }],
    });
    expect(rpc).toHaveBeenCalledWith('get_my_profile');
    expect(JSON.stringify(rpc.mock.calls[0])).not.toMatch(/user.?id|email/i);
  });

  it('maps only the explicit allow-list to the update RPC', async () => {
    const { client, rpc } = makeClient({ ...serverProfile, displayName: 'Ayo M.' });
    const repository = new LocalSupabaseProfileRepository(client);

    await repository.updateMyProfile({
      displayName: 'Ayo M.',
      campusSlug: 'lugazi',
      pronouns: null,
      bio: null,
      interestSlugs: ['football', 'music'],
      profileVisibility: 'campus',
      showCampus: true,
      showInterests: true,
      inAppNotifications: { campusUpdates: true, profileTips: false },
    });

    expect(rpc).toHaveBeenCalledWith('update_my_profile', {
      p_fields: {
        display_name: 'Ayo M.',
        campus_slug: 'lugazi',
        pronouns: null,
        bio: null,
        interest_slugs: ['football', 'music'],
        profile_visibility: 'campus',
        show_campus: true,
        show_interests: true,
        in_app_community_updates: true,
        in_app_profile_tips: false,
      },
    });
    expect(JSON.stringify(rpc.mock.calls[0])).not.toMatch(/user.?id|email|is.?verified|role|age/i);
  });

  it.each([
    { userId: 'other-user' },
    { email: 'person@example.test' },
    { age: 17 },
    { isVerified: true },
    { verificationStatus: 'verified' },
    { role: 'admin' },
  ])('rejects forged fields before reaching SQL: %p', async (fields) => {
    const { client, rpc } = makeClient();
    const repository = new LocalSupabaseProfileRepository(client);

    await expect(repository.updateMyProfile(fields as never)).rejects.toBeInstanceOf(ProfileFailure);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('rejects unexpected private/auth fields in a server profile response', async () => {
    const { client } = makeClient({ ...serverProfile, email: 'hidden@example.test' });
    const repository = new LocalSupabaseProfileRepository(client);

    await expect(repository.getMyProfile()).rejects.toMatchObject({ code: 'INVALID_DATA' });
  });

  it('calls the trusted deletion function without an account identifier', async () => {
    const { client, invoke } = makeClient();
    const repository = new LocalSupabaseProfileRepository(client);

    await expect(repository.deleteMyAccount()).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledWith('delete-my-account', { body: {} });
    expect(JSON.stringify(invoke.mock.calls[0])).not.toMatch(/user.?id|email/i);
  });

  it('maps deletion transport failures to a safe user-facing contract', async () => {
    const { client } = makeClient();
    (client.functions.invoke as jest.Mock).mockResolvedValue({ data: null, error: new Error('service_role=secret') });
    const repository = new LocalSupabaseProfileRepository(client);

    await expect(repository.deleteMyAccount()).rejects.toMatchObject({
      code: 'DELETE_UNAVAILABLE',
      message: expect.not.stringContaining('service_role'),
    });
  });
});
