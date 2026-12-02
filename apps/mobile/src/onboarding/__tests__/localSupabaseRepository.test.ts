import type { SupabaseClient } from '@supabase/supabase-js';

import { LocalSupabaseOnboardingRepository } from '@/src/onboarding/localSupabaseRepository';
import { OnboardingFailure } from '@/src/onboarding/errors';
import { createInitialOnboardingState } from '@/src/onboarding/validation';
import { ONBOARDING_CONSENT_VERSION } from '@/src/onboarding/types';

const serverState = {
  ...createInitialOnboardingState(),
  step: 'profile' as const,
  campusSlug: 'namugongo' as const,
  consentState: 'accepted' as const,
  consentVersion: ONBOARDING_CONSENT_VERSION,
};

function makeClient(data: unknown = serverState, error: unknown = null) {
  const rpc = jest.fn().mockResolvedValue({ data, error });
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

describe('local Supabase onboarding RPC adapter', () => {
  it('loads private onboarding state using the authenticated RPC without sending a user ID', async () => {
    const { client, rpc } = makeClient();
    const repository = new LocalSupabaseOnboardingRepository(client);

    expect(repository.mode).toBe('local-supabase');
    expect(await repository.getState('caller-controlled-id')).toMatchObject({
      campusSlug: 'namugongo',
      consentState: 'accepted',
      verificationStatus: 'pending',
    });
    expect(rpc).toHaveBeenCalledWith('get_my_onboarding_state');
  });

  it('maps only allow-listed fields and omits user ID, age, role and verification values from writes', async () => {
    const { client, rpc } = makeClient(serverState);
    const repository = new LocalSupabaseOnboardingRepository(client);

    await repository.saveStep('caller-controlled-id', {
      nextStep: 'interests',
      fields: {
        campusSlug: 'namugongo',
        consentState: 'accepted',
        consentVersion: ONBOARDING_CONSENT_VERSION,
        displayName: 'Ayo Demo',
        pronouns: 'they-them',
        bio: 'Synthetic profile.',
        interestSlugs: ['music'],
        profileVisibility: 'restricted',
      },
    });

    expect(rpc).toHaveBeenCalledWith('save_my_onboarding_step', {
      p_step: 'interests',
      p_fields: {
        campus_slug: 'namugongo',
        consent_state: 'accepted',
        consent_version: ONBOARDING_CONSENT_VERSION,
        display_name: 'Ayo Demo',
        pronouns: 'they-them',
        bio: 'Synthetic profile.',
        interest_slugs: ['music'],
        profile_visibility: 'restricted',
      },
    });
    const serialized = JSON.stringify(rpc.mock.calls[0]);
    expect(serialized).not.toContain('caller-controlled-id');
    expect(serialized).not.toContain('age');
    expect(serialized).not.toContain('verification_status');
    expect(serialized).not.toContain('campus_role');
  });

  it('sends an explicit null campus without inventing a selection', async () => {
    const { client, rpc } = makeClient({ ...createInitialOnboardingState(), step: 'age-consent', displayName: 'Ayo', campusSlug: null });
    const repository = new LocalSupabaseOnboardingRepository(client);
    await repository.saveStep('ignored', { nextStep: 'age-consent', fields: { campusSlug: null, displayName: 'Ayo' } });
    expect(rpc).toHaveBeenCalledWith('save_my_onboarding_step', { p_step: 'age-consent', p_fields: { campus_slug: null, display_name: 'Ayo' } });
  });

  it('rejects forged verification and age fields before an RPC call', async () => {
    const { client, rpc } = makeClient();
    const repository = new LocalSupabaseOnboardingRepository(client);

    await expect(repository.saveStep('ignored-user-id', {
      nextStep: 'welcome',
      fields: { isVerified: true } as never,
    })).rejects.toBeInstanceOf(OnboardingFailure);
    await expect(repository.saveStep('ignored-user-id', {
      nextStep: 'welcome',
      fields: { age: 17 } as never,
    })).rejects.toBeInstanceOf(OnboardingFailure);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('completes through a user-scoped RPC with no mutable status arguments', async () => {
    const { client, rpc } = makeClient({ ...serverState, step: 'welcome', isComplete: true, displayName: 'Ayo Demo' });
    const repository = new LocalSupabaseOnboardingRepository(client);

    await repository.complete('caller-controlled-id');
    expect(rpc).toHaveBeenCalledWith('complete_my_onboarding');
    expect(JSON.stringify(rpc.mock.calls[0])).not.toContain('verified');
    expect(JSON.stringify(rpc.mock.calls[0])).not.toContain('caller-controlled-id');
  });

  it('maps provider failures to safe, non-sensitive feedback', async () => {
    const { client } = makeClient(null, { code: 'XX000', message: 'password=never-display table profiles' });
    const repository = new LocalSupabaseOnboardingRepository(client);

    await expect(repository.getState('any-user')).rejects.toMatchObject({
      code: 'UNAVAILABLE',
      message: expect.stringContaining('onboarding progress could not be reached'),
    });
    await expect(repository.getState('any-user')).rejects.not.toThrow('never-display');
  });

  it('rejects a non-pending verification value from the server response', async () => {
    const { client } = makeClient({ ...serverState, verificationStatus: 'verified' });
    const repository = new LocalSupabaseOnboardingRepository(client);

    await expect(repository.getState('any-user')).rejects.toMatchObject({ code: 'INVALID_DATA' });
  });
});
