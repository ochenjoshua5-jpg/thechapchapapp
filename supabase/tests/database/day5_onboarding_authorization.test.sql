begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic local-only auth identity. Never use real student records here.
insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data
)
values (
  '00000000-0000-4000-8000-000000000051',
  'authenticated',
  'authenticated',
  'onboarding-owner@example.test',
  '',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb
)
on conflict (id) do nothing;

select plan(30);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000051';

select is(
  (select profile_visibility from public.profiles),
  'restricted',
  'new profile visibility defaults to restricted'
);
select is(
  (select verification_status from public.profiles),
  'pending',
  'new verification status is pending'
);
select is(
  (select onboarding_step from public.profiles),
  'campus',
  'new account resumes at campus selection'
);
select ok(
  not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
       and column_name in ('age', 'date_of_birth', 'campus_role', 'is_verified', 'student_id', 'phone')
  ),
  'age, DOB, campus role, verification flag, student ID and phone are not profile columns'
);

select lives_ok(
  $$select public.save_my_onboarding_step('age-consent', '{"campus_slug":"namugongo"}'::jsonb)$$,
  'owner may save an allow-listed campus and resume at the consent screen'
);
select is(
  (select campus_slug from public.profiles),
  'namugongo',
  'selected campus is persisted'
);

select lives_ok(
  $$select public.save_my_onboarding_step(
    'profile',
    '{"consent_state":"accepted","consent_version":"chapchap-onboarding-notice-v1"}'::jsonb
  )$$,
  'owner may persist acceptance of the current versioned notice'
);
select is(
  (select consent_state from public.profiles),
  'accepted',
  'consent state is persisted'
);
select is(
  (select consent_version from public.profiles),
  'chapchap-onboarding-notice-v1',
  'consent version is persisted'
);
select ok(
  (select consent_accepted_at is not null from public.profiles),
  'consent acceptance time is recorded by the server'
);

select lives_ok(
  $$select public.save_my_onboarding_step(
    'interests',
    '{"display_name":"Ayo Demo","pronouns":"they-them","bio":"A synthetic test profile."}'::jsonb
  )$$,
  'owner may save only allow-listed, validated profile fields'
);
select is(
  (select display_name from public.profiles),
  'Ayo Demo',
  'display name is persisted after trimming and validation'
);
select is(
  (select pronouns from public.profiles),
  'they-them',
  'allow-listed pronoun choice is persisted'
);
select is(
  (select bio from public.profiles),
  'A synthetic test profile.',
  'short bio is persisted'
);

select lives_ok(
  $$select public.save_my_onboarding_step(
    'privacy',
    '{"interest_slugs":["reading","music"]}'::jsonb
  )$$,
  'owner may save catalogue-backed interests and resume at privacy setup'
);
select is(
  (select array_to_string(interest_slugs, ',') from public.profiles),
  'reading,music',
  'only selected allow-listed interests are persisted'
);

select lives_ok(
  $$select public.save_my_onboarding_step('welcome', '{"profile_visibility":"restricted"}'::jsonb)$$,
  'owner may save restricted privacy and reach the welcome screen'
);
select is(
  (select profile_visibility from public.profiles),
  'restricted',
  'restricted visibility choice remains persisted'
);
select is(
  (select onboarding_step from public.profiles),
  'welcome',
  'the current screen is persisted for session resume'
);
select ok(
  (select onboarding_completed_at is null from public.profiles),
  'onboarding is not marked complete before the final action'
);

select lives_ok(
  $$select public.complete_my_onboarding()$$,
  'owner may complete onboarding after required server checks pass'
);
select ok(
  (select onboarding_completed_at is not null from public.profiles),
  'completion is persisted by the server'
);
select is(
  (select verification_status from public.profiles),
  'pending',
  'completing onboarding does not change pending verification'
);

select throws_ok(
  $$select public.save_my_onboarding_step('welcome', '{"age":17}'::jsonb)$$,
  '22023',
  null,
  'client-supplied age is rejected'
);
select throws_ok(
  $$select public.save_my_onboarding_step('welcome', '{"is_verified":true}'::jsonb)$$,
  '22023',
  null,
  'client-supplied verified flag is rejected'
);
select throws_ok(
  $$select public.save_my_onboarding_step('welcome', '{"campus_role":"admin"}'::jsonb)$$,
  '22023',
  null,
  'client-supplied campus role is rejected'
);
select throws_ok(
  $$select public.save_my_onboarding_step('welcome', '{"verification_status":"verified"}'::jsonb)$$,
  '22023',
  null,
  'client-supplied verification status is rejected'
);
select throws_ok(
  $$update public.profiles set verification_status = 'verified'$$,
  '42501',
  null,
  'authenticated users cannot update verification directly'
);

set local role anon;
select throws_ok(
  $$select public.get_my_onboarding_state()$$,
  '42501',
  null,
  'anonymous clients cannot call the private onboarding state RPC'
);
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000051';
select is(
  (select verification_status from public.profiles),
  'pending',
  'rejected self-verification attempts leave the server status pending'
);

select * from finish();
rollback;
