begin;
create extension if not exists pgtap with schema extensions;

-- Synthetic identities only. Two campus-less users share the open-community scope; one user is at Bweyogerere.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000a01', 'authenticated', 'authenticated', 'open-a@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000a02', 'authenticated', 'authenticated', 'open-b@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000a03', 'authenticated', 'authenticated', 'campus-c@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb);

select plan(21);

-- The shared scope is a real campus row for foreign keys but never appears in the public catalogue.
set local role anon;
select is((select count(*)::int from public.campuses), 3, 'anonymous catalogue lists only the three selectable campuses');
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a01';
select is((select count(*)::int from public.campuses where slug = 'open-community'), 0, 'authenticated users cannot read the open-community scope row');

-- Onboarding without a campus, then with one. Users cannot choose the open scope themselves.
select throws_ok($$select public.save_my_onboarding_step('age-consent', '{"campus_slug":"open-community","display_name":"Open A"}'::jsonb)$$, '22023', null, 'users cannot select the open scope through onboarding');
select lives_ok($$select public.save_my_onboarding_step('age-consent', '{"campus_slug":null,"display_name":"Open A"}'::jsonb)$$, 'campus-less user saves onboarding');
select lives_ok($$select public.save_my_onboarding_step('welcome', '{"consent_state":"accepted","consent_version":"chapchap-onboarding-notice-v1"}'::jsonb)$$, 'campus-less user accepts the notice');
select lives_ok($$select public.complete_my_onboarding()$$, 'campus-less user completes onboarding');
reset role;

-- Complete the other two accounts through the same RPCs.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a02';
select lives_ok($$select public.save_my_onboarding_step('age-consent', '{"display_name":"Open B"}'::jsonb)$$, 'second campus-less user saves onboarding');
select lives_ok($$select public.save_my_onboarding_step('welcome', '{"consent_state":"accepted","consent_version":"chapchap-onboarding-notice-v1"}'::jsonb)$$, 'second campus-less user accepts the notice');
select lives_ok($$select public.complete_my_onboarding()$$, 'second campus-less user completes onboarding');
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a03';
select lives_ok($$select public.save_my_onboarding_step('age-consent', '{"campus_slug":"bweyogerere","display_name":"Campus C"}'::jsonb)$$, 'campus user saves onboarding');
select lives_ok($$select public.save_my_onboarding_step('welcome', '{"consent_state":"accepted","consent_version":"chapchap-onboarding-notice-v1"}'::jsonb)$$, 'campus user accepts the notice');
select lives_ok($$select public.complete_my_onboarding()$$, 'campus user completes onboarding');
reset role;

-- Posts from the campus-less user land in the open scope; campus posts keep their campus.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a01';
select lives_ok($$select public.create_community_post('Open scope hello.', '00000000-0000-4000-8000-0000000a0001'::uuid)$$, 'campus-less user creates a post');
reset role;
select is((select campus_slug from public.community_posts where body = 'Open scope hello.'), 'open-community', 'campus-less post is stored in the open scope');
update public.community_posts set moderation_state = 'approved', moderated_at = clock_timestamp()
 where body = 'Open scope hello.';

-- Shared visibility: the second campus-less user sees it; the campus user does not.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a02';
select ok(exists (select 1 from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value) where item.value ->> 'body' = 'Open scope hello.'), 'second campus-less user reads the open-scope feed');
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a03';
select ok(not exists (select 1 from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value) where item.value ->> 'body' = 'Open scope hello.'), 'campus user does not read the open-scope feed');

-- Connections stay inside one scope: campus-visible open-scope users connect with each other, not with campus users.
reset role;
update public.profiles set profile_visibility = 'campus' where user_id in (
  '00000000-0000-4000-8000-000000000a01', '00000000-0000-4000-8000-000000000a02', '00000000-0000-4000-8000-000000000a03');
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a03';
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000a01', '00000000-0000-4000-8000-0000000a0003'::uuid)$$, '42501', null, 'campus user cannot request an open-scope user');
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a02';
select lives_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000a01', '00000000-0000-4000-8000-0000000a0004'::uuid)$$, 'open-scope user requests another open-scope user');
reset role;

-- A block in either direction removes the open-scope author from the reader's feed immediately.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a02';
select lives_ok($$select public.block_safety_target('profile', '00000000-0000-4000-8000-000000000a01')$$, 'reader blocks the open-scope author');
select ok(not exists (select 1 from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value) where item.value ->> 'body' = 'Open scope hello.'), 'a block removes the author from the reader feed');
reset role;

-- A suspended open-scope account loses read access at once.
update public.profiles set account_status = 'suspended' where user_id = '00000000-0000-4000-8000-000000000a01';
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000a01';
select throws_ok($$select public.get_campus_feed(null, 50)$$, '42501', null, 'suspended open-scope account cannot read the feed');
reset role;

select * from finish();
rollback;
