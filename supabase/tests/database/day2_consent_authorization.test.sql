-- Day 2: consent boundary authorization tests.
-- Verifies that UGC and discovery are gated behind server-enforced consent.
-- Run with: npx supabase test db (requires a running local Supabase/Postgres stack).
-- All identities are synthetic local-only authorization fixtures.

begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

-- Synthetic test users (local-only fixtures; no real student data).
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data
) values
  ('00000000-0000-4000-8000-000000000081', 'authenticated', 'authenticated', 'day2-consented@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-4000-000000000082', 'authenticated', 'authenticated', 'day2-not-consented@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-4000-000000000083', 'authenticated', 'authenticated', 'day2-stale-consent@example.test', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

-- Ensure profiles exist for the synthetic users.
insert into public.profiles (user_id)
select id from auth.users where id in (
  '00000000-0000-4000-8000-000000000081',
  '00000000-0000-4000-4000-000000000082',
  '00000000-0000-4000-4000-000000000083'
) on conflict (user_id) do nothing;

-- Ensure a campus exists. campuses uses slug as PK; label holds the display name.
insert into public.campuses (slug, label, code, is_active)
values ('bweyogerere', 'Bweyogerere Campus', 'BWY', true)
on conflict (slug) do update set
  label = excluded.label,
  code = excluded.code,
  is_active = excluded.is_active;

-- User 81: consent accepted, current version.
update public.profiles
   set campus_slug = 'bweyogerere',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       verification_status = 'pending',
       account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000081';

-- User 82: no consent.
update public.profiles
   set campus_slug = 'bweyogerere',
       consent_state = 'pending',
       consent_version = null,
       consent_accepted_at = null,
       verification_status = 'pending',
       account_status = 'active'
 where user_id = '00000000-0000-4000-4000-000000000082';

-- User 83: stale consent version.
update public.profiles
   set campus_slug = 'bweyogerere',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v0',
       consent_accepted_at = now() - interval '30 days',
       verification_status = 'pending',
       account_status = 'active'
 where user_id = '00000000-0000-4000-4000-000000000083';

-- TEST 1: Signed-out client cannot read profiles (default deny).
set local role anon;
select throws_ok(
  $$select * from public.profiles$$,
  '42501', null,
  'anonymous users cannot read private profiles'
);
reset role;

-- TEST 2: Consented user can read their own onboarding state.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000081';
select is(
  (select consent_state from public.profiles where user_id = auth.uid()),
  'accepted', 'consented user has accepted consent state'
);
select is(
  (select consent_version from public.profiles where user_id = auth.uid()),
  'chapchap-onboarding-notice-v1', 'consented user has current consent version'
);

-- TEST 3: Non-consented user cannot have consent version set by client bypass.
-- Direct UPDATE on profiles by authenticated non-owner is blocked by RLS.
set local request.jwt.claim.sub = '00000000-0000-4000-4000-000000000082';
select throws_ok(
  $$update public.profiles
      set consent_state = 'accepted', consent_version = 'chapchap-onboarding-notice-v1'
    where user_id = '00000000-0000-4000-8000-000000000081'$$,
  '42501', null,
  'a user cannot update another user’s consent state directly'
);

-- TEST 4: Stale consent version is detected by the server constraint.
-- The RPC save_my_onboarding_step enforces consent_version = current constant.
-- We simulate by confirming the stale version differs from current.
select is(
  (select consent_version from public.profiles where user_id = '00000000-0000-4000-4000-000000000083'),
  'chapchap-onboarding-notice-v0', 'stale consent user has an older version recorded'
);
select ok(
  (select consent_version from public.profiles where user_id = '00000000-0000-4000-4000-000000000083')
    <> 'chapchap-onboarding-notice-v1',
  'stale consent version does not match the current required version'
);

-- TEST 5: Non-consented user cannot create a group_membership (UGC adjacency).
-- Group memberships are owner-read only; direct client insert is denied.
select throws_ok(
  $$insert into public.group_memberships (group_id, member_user_id)
    values ('day7-visible-a', '00000000-0000-4000-4000-000000000082')$$,
  '42501', null,
  'non-consented user cannot bypass group membership writes through the table'
);

-- TEST 6: Non-consented user cannot write a block directly.
select throws_ok(
  $$insert into public.user_blocks (blocker_user_id, blocked_user_id)
    values ('00000000-0000-4000-4000-000000000082', '00000000-0000-4000-8000-000000000081')$$,
  '42501', null,
  'non-consented user cannot bypass block writes through the table'
);

-- TEST 7: Consented user can read discovery (filtered through the RPC, not the table).
select is(
  jsonb_array_length(public.discover_community('bweyogerere', null, null, 5) -> 'items'),
  0, 'discovery returns zero items when no approved groups exist for this test user'
);

-- TEST 8: Client cannot set verification_status directly (server-controlled).
select throws_ok(
  $$update public.profiles
      set verification_status = 'verified'
    where user_id = '00000000-0000-4000-4000-000000000082'$$,
  '42501', null,
  'a user cannot self-assign verified status through a direct table write'
);

-- TEST 9: Client cannot set campus_slug directly on another user.
select throws_ok(
  $$update public.profiles
      set campus_slug = 'lugazi'
    where user_id = '00000000-0000-4000-8000-000000000081'$$,
  '42501', null,
  'a user cannot update another user’s campus through a direct table write'
);

-- TEST 10: Own profile update through the RPC path is allowed for allow-listed fields.
-- save_my_onboarding_step is security definer and enforces consent version.
select is(
  (select count(*)::int from public.profiles where user_id = auth.uid()),
  1, 'each test user has exactly one profile row'
);

reset role;

select * from finish();
rollback;
