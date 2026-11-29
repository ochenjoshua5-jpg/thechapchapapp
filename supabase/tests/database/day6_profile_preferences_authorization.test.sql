begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic local-only auth identities. Never use real student data here.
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
values
  (
    '00000000-0000-4000-8000-000000000061',
    'authenticated',
    'authenticated',
    'day6-owner@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000062',
    'authenticated',
    'authenticated',
    'day6-other@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  )
on conflict (id) do nothing;

select plan(23);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000061';

select is(
  (select profile_visibility from public.profiles),
  'restricted',
  'owner profile visibility starts restricted'
);
select ok(
  not (select show_campus or show_interests or in_app_community_updates or in_app_profile_tips from public.profiles),
  'campus, interests, and optional in-app notices default off'
);
select ok(
  not (public.get_my_profile() ? 'user_id')
    and not (public.get_my_profile() ? 'email')
    and not (public.get_my_profile() ? 'onlineStatus')
    and not (public.get_my_profile() ? 'profileVisitors'),
  'owner profile DTO omits account identity and tracking fields'
);

select lives_ok(
  $$select public.update_my_profile(
    '{
      "display_name":"Ayo Owner",
      "campus_slug":"bweyogerere",
      "pronouns":"they-them",
      "bio":"A private test intro.",
      "interest_slugs":["music","reading"],
      "profile_visibility":"campus",
      "show_campus":true,
      "show_interests":true,
      "in_app_community_updates":true,
      "in_app_profile_tips":true
    }'::jsonb
  )$$,
  'owner may update only allow-listed profile and preference fields'
);
select is((select display_name from public.profiles), 'Ayo Owner', 'owner display name is saved');
select is((select campus_slug from public.profiles), 'bweyogerere', 'owner may change to a listed sample campus');
select is((select pronouns from public.profiles), 'they-them', 'owner pronouns are saved from the allow-list');
select is((select bio from public.profiles), 'A private test intro.', 'owner bio is saved');
select is((select array_to_string(interest_slugs, ',' ) from public.profiles), 'music,reading', 'owner interests are saved from the catalogue');
select is((select profile_visibility from public.profiles), 'campus', 'owner may explicitly choose campus-only visibility');
select ok((select show_campus and show_interests from public.profiles), 'owner may change profile-card visibility preferences');
select ok((select in_app_community_updates and in_app_profile_tips from public.profiles), 'owner may change optional in-app notification preferences');
select is(public.get_my_profile() ->> 'displayName', 'Ayo Owner', 'owner RPC returns the updated private profile');

select throws_ok(
  $$select public.update_my_profile('{"user_id":"00000000-0000-4000-8000-000000000062","display_name":"Forged"}'::jsonb)$$,
  '22023',
  null,
  'caller-supplied user ID is not an allowed update field'
);
select throws_ok(
  $$select public.update_my_profile('{"age":17}'::jsonb)$$,
  '22023',
  null,
  'age is not an allowed update field'
);
select throws_ok(
  $$select public.update_my_profile('{"is_verified":true}'::jsonb)$$,
  '22023',
  null,
  'verification state is not an allowed update field'
);
select throws_ok(
  $$select public.update_my_profile('{"online_status":true}'::jsonb)$$,
  '22023',
  null,
  'presence/tracking fields are not an allowed update field'
);
select throws_ok(
  $$update public.profiles set display_name = 'Direct update'$$,
  '42501',
  null,
  'authenticated clients cannot bypass the allow-listed profile RPC'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000062';
select ok(
  public.get_my_profile() ->> 'displayName' is null,
  'a second user cannot read the first user profile through the owner RPC'
);
select lives_ok(
  $$select public.update_my_profile('{"display_name":"Other Ayo"}'::jsonb)$$,
  'second user may update their own profile'
);

reset role;
select is(
  (select display_name from public.profiles where user_id = '00000000-0000-4000-8000-000000000061'),
  'Ayo Owner',
  'second user update cannot change the first user row'
);
select is(
  (select display_name from public.profiles where user_id = '00000000-0000-4000-8000-000000000062'),
  'Other Ayo',
  'second user update is written only to their own row'
);

set local role anon;
select throws_ok(
  $$select public.get_my_profile()$$,
  '42501',
  null,
  'anonymous role cannot call the private profile RPC'
);

select * from finish();
rollback;
