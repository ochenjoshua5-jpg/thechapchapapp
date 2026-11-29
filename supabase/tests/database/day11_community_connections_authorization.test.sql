begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic users only. Eligible peers share Bweyogerere; the remaining profiles are
-- restricted, incomplete, suspended, cross-campus, or blocked in either direction.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data
) values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'day11-sender@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'day11-recipient@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000103', 'authenticated', 'authenticated', 'day11-peer@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000104', 'authenticated', 'authenticated', 'day11-blocker@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000105', 'authenticated', 'authenticated', 'day11-blocked@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000106', 'authenticated', 'authenticated', 'day11-suspended@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000107', 'authenticated', 'authenticated', 'day11-incomplete@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000108', 'authenticated', 'authenticated', 'day11-cross-campus@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000109', 'authenticated', 'authenticated', 'day11-restricted@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000110', 'authenticated', 'authenticated', 'day11-later-blocked@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

update public.profiles
   set campus_slug = 'bweyogerere',
       onboarding_step = 'welcome',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       display_name = case user_id
         when '00000000-0000-4000-8000-000000000101' then 'Day11 Sender'
         when '00000000-0000-4000-8000-000000000102' then 'Day11 Recipient'
         when '00000000-0000-4000-8000-000000000103' then 'Day11 Peer'
         when '00000000-0000-4000-8000-000000000104' then 'Day11 Blocker'
         when '00000000-0000-4000-8000-000000000105' then 'Day11 Blocked'
         when '00000000-0000-4000-8000-000000000106' then 'Day11 Suspended'
         when '00000000-0000-4000-8000-000000000107' then 'Day11 Incomplete'
         when '00000000-0000-4000-8000-000000000109' then 'Day11 Restricted'
         when '00000000-0000-4000-8000-000000000110' then 'Day11 Later Blocked'
         else display_name
       end,
       onboarding_completed_at = now(),
       profile_visibility = 'campus',
       account_status = 'active'
 where user_id in (
   '00000000-0000-4000-8000-000000000101',
   '00000000-0000-4000-8000-000000000102',
   '00000000-0000-4000-8000-000000000103',
   '00000000-0000-4000-8000-000000000104',
   '00000000-0000-4000-8000-000000000105',
   '00000000-0000-4000-8000-000000000106',
   '00000000-0000-4000-8000-000000000109',
   '00000000-0000-4000-8000-000000000110'
 );
update public.profiles
   set account_status = 'suspended'
 where user_id = '00000000-0000-4000-8000-000000000106';
update public.profiles
   set campus_slug = 'bweyogerere', display_name = 'Day11 Incomplete', profile_visibility = 'campus'
 where user_id = '00000000-0000-4000-8000-000000000107';
update public.profiles
   set campus_slug = 'lugazi',
       onboarding_step = 'welcome',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       display_name = 'Day11 Cross Campus',
       onboarding_completed_at = now(),
       profile_visibility = 'campus',
       account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000108';
update public.profiles
   set profile_visibility = 'restricted'
 where user_id = '00000000-0000-4000-8000-000000000109';

insert into public.user_blocks (blocker_user_id, blocked_user_id) values
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000101'),
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000105')
on conflict (blocker_user_id, blocked_user_id) do nothing;

select plan(61);

set local role anon;
select throws_ok($$select public.get_my_community_connections()$$, '42501', null, 'anonymous users cannot list community connections');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000501')$$, '42501', null, 'anonymous users cannot send a request');
select throws_ok($$select public.accept_community_connection('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502')$$, '42501', null, 'anonymous users cannot accept a request');
select throws_ok($$select public.reject_community_connection('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000503')$$, '42501', null, 'anonymous users cannot reject a request');
select throws_ok($$select * from public.community_connection_requests$$, '42501', null, 'anonymous users cannot read connection rows');
select throws_ok($$select * from public.community_connection_idempotency$$, '42501', null, 'anonymous users cannot read the retry ledger');
select throws_ok($$select * from private.product_feature_gates$$, '42501', null, 'anonymous users cannot read private feature gates');
select throws_ok($$select private.assert_romantic_action_enabled('dating_swipe', 'teen')$$, '42501', null, 'anonymous clients cannot invoke the internal romantic feature gate');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';

select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000501') ->> 'status',
  'pending',
  'an eligible same-campus user can create an explicit pending community request'
);
select set_config(
  'day11.request_id',
  public.request_community_connection('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000501') ->> 'requestId',
  true
);
select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000501') ->> 'idempotent',
  'true',
  'an identical request retry returns the prior result'
);
select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000504') ->> 'idempotent',
  'true',
  'a repeated request with a new retry key still returns the one existing request'
);
select is(
  jsonb_array_length(public.get_my_community_connections() -> 'outgoing'),
  1,
  'repeated requests never create duplicate outgoing list entries'
);
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000501')$$, '23505', null, 'one idempotency key cannot be reused for a different target');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000505')$$, '22023', null, 'self-requests are rejected server-side');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000506')$$, '42501', null, 'cross-campus requests are denied');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000507')$$, '42501', null, 'restricted profiles cannot receive community requests');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000508')$$, '42501', null, 'suspended profiles cannot receive community requests');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000509')$$, '42501', null, 'incomplete profiles cannot receive community requests');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000510')$$, '42501', null, 'a request is denied when the other person has blocked the caller');
select throws_ok($$select public.request_community_connection('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000511')$$, '42501', null, 'a request is denied when the caller has blocked the other person');
select ok(
  exists (
    select 1
      from pg_catalog.pg_trigger as trigger_row
      join pg_catalog.pg_class as table_row on table_row.oid = trigger_row.tgrelid
      join pg_catalog.pg_namespace as schema_row on schema_row.oid = table_row.relnamespace
     where schema_row.nspname = 'public'
       and table_row.relname = 'user_blocks'
       and trigger_row.tgname = 'user_blocks_lock_connection_pair'
       and not trigger_row.tgisinternal
  ),
  'block inserts lock both connection profiles before writing'
);
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000103';
select is(
  public.block_safety_target('profile', '00000000-0000-4000-8000-000000000110') ->> 'blocked',
  'true',
  'an authenticated owner can add a block through the validated pair-lock path'
);
select is(
  (select count(*)::int from public.user_blocks
    where blocker_user_id = auth.uid()
      and blocked_user_id = '00000000-0000-4000-8000-000000000110'),
  1,
  'an authenticated owner can add a block while the pair-lock trigger runs'
);
reset role;
delete from public.user_blocks
 where blocker_user_id = '00000000-0000-4000-8000-000000000103'
   and blocked_user_id = '00000000-0000-4000-8000-000000000110';
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';

select is(
  public.get_my_community_connections() -> 'outgoing' -> 0 ->> 'userId',
  '00000000-0000-4000-8000-000000000102',
  'the caller can list their own pending outgoing request'
);
select is(
  (select count(*)::int from jsonb_array_elements(public.get_my_community_connections() -> 'candidates') as candidate where candidate ->> 'userId' = '00000000-0000-4000-8000-000000000103'),
  1,
  'same-campus eligible unblocked profiles appear as candidates'
);
select is(
  (select count(*)::int from jsonb_array_elements(public.get_my_community_connections() -> 'candidates') as candidate where candidate ->> 'userId' in (
    '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000104',
    '00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000106',
    '00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000108',
    '00000000-0000-4000-8000-000000000109'
  )),
  0,
  'the candidate list excludes existing requests, blocks, ineligible, restricted, and cross-campus profiles'
);
select ok(
  ((public.get_my_community_connections() -> 'outgoing' -> 0) - 'requestId' - 'userId' - 'displayName' - 'createdAt') = '{}'::jsonb,
  'request DTO contains only its approved public projection'
);
select throws_ok($$select * from public.community_connection_requests$$, '42501', null, 'authenticated users cannot scan connection rows directly');
select throws_ok($$insert into public.community_connection_requests (requester_user_id, recipient_user_id) values (auth.uid(), '00000000-0000-4000-8000-000000000103')$$, '42501', null, 'authenticated users cannot bypass the request RPC');
select throws_ok($$select * from public.community_connection_idempotency$$, '42501', null, 'authenticated users cannot read the private retry ledger');
select throws_ok($$select public.accept_community_connection(current_setting('day11.request_id')::uuid, '00000000-0000-4000-8000-000000000512')$$, '42501', null, 'the requester cannot accept their own outgoing request');
select throws_ok($$select public.reject_community_connection(current_setting('day11.request_id')::uuid, '00000000-0000-4000-8000-000000000513')$$, '42501', null, 'the requester cannot reject their own outgoing request');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000102';
select is(jsonb_array_length(public.get_my_community_connections() -> 'incoming'), 1, 'the recipient can list their own incoming request');
select is(
  public.accept_community_connection(current_setting('day11.request_id')::uuid, '00000000-0000-4000-8000-000000000520') ->> 'status',
  'accepted',
  'only the recipient can accept a pending community request'
);
select is(
  public.accept_community_connection(current_setting('day11.request_id')::uuid, '00000000-0000-4000-8000-000000000520') ->> 'idempotent',
  'true',
  'accept retries return the stored result without another transition'
);
select is(
  public.accept_community_connection(current_setting('day11.request_id')::uuid, '00000000-0000-4000-8000-000000000521') ->> 'idempotent',
  'true',
  'repeated accepts remain idempotent with a new retry key'
);
select is(jsonb_array_length(public.get_my_community_connections() -> 'accepted'), 1, 'accepted community connections appear in the recipient Mukwanos list');
select is(
  public.get_my_community_connections() -> 'accepted' -> 0 ->> 'userId',
  '00000000-0000-4000-8000-000000000101',
  'accepted list entries contain the other eligible community member'
);

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(jsonb_array_length(public.get_my_community_connections() -> 'accepted'), 1, 'both participants can list their accepted community connection');
select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000501') ->> 'status',
  'pending',
  'an idempotency replay preserves the original request result after acceptance'
);
select is(
  jsonb_array_length(public.get_my_community_connections() -> 'accepted'),
  1,
  'a pair appears only once in Mukwanos after acceptance'
);

select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000530') ->> 'status',
  'pending',
  'a new eligible peer request can be opened for a later reject test'
);
select set_config(
  'day11.reject_request_id',
  public.request_community_connection('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000530') ->> 'requestId',
  true
);

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000103';
select is(
  public.reject_community_connection(current_setting('day11.reject_request_id')::uuid, '00000000-0000-4000-8000-000000000531') ->> 'status',
  'rejected',
  'the recipient can reject a pending request without creating a Mukwanos connection'
);
select is(
  public.reject_community_connection(current_setting('day11.reject_request_id')::uuid, '00000000-0000-4000-8000-000000000531') ->> 'idempotent',
  'true',
  'reject retries return the stored result'
);
select is(
  public.reject_community_connection(current_setting('day11.reject_request_id')::uuid, '00000000-0000-4000-8000-000000000534') ->> 'idempotent',
  'true',
  'repeated declines remain idempotent with a new retry key'
);
select is(jsonb_array_length(public.get_my_community_connections() -> 'incoming'), 0, 'rejected requests leave the incoming request list');
select throws_ok($$select public.accept_community_connection(current_setting('day11.reject_request_id')::uuid, '00000000-0000-4000-8000-000000000532')$$, '23505', null, 'a rejected request cannot later be accepted');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000533') ->> 'status',
  'rejected',
  'repeat requests after a decline do not reopen or duplicate the rejected row'
);
select is(
  jsonb_array_length(public.get_my_community_connections() -> 'outgoing'),
  0,
  'a declined pair cannot be reopened by another request'
);

select is(
  public.request_community_connection('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000540') ->> 'status',
  'pending',
  'an eligible request is created before a subsequent block'
);
select set_config(
  'day11.blocked_request_id',
  public.request_community_connection('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000540') ->> 'requestId',
  true
);

reset role;
insert into public.user_blocks (blocker_user_id, blocked_user_id)
values ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000101')
on conflict (blocker_user_id, blocked_user_id) do nothing;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000110';
select throws_ok($$select public.accept_community_connection(current_setting('day11.blocked_request_id')::uuid, '00000000-0000-4000-8000-000000000541')$$, '42501', null, 'a bidirectional block added after the request prevents acceptance');
select is(jsonb_array_length(public.get_my_community_connections() -> 'incoming'), 0, 'blocked requests are not exposed in the incoming list');

reset role;
select is((select count(*)::int from private.product_feature_gates where audience_mode = 'teen' and enabled is false), 4, 'all four teen romantic action flags default to false');
select throws_ok($$select private.assert_romantic_action_enabled('dating_swipe', 'teen')$$, '42501', null, 'a false dating swipe flag denies the server action');
select throws_ok($$select private.assert_romantic_action_enabled('dating_like', 'teen')$$, '42501', null, 'a false dating like flag denies the server action');
select throws_ok($$select private.assert_romantic_action_enabled('dating_match', 'teen')$$, '42501', null, 'a false dating match flag denies the server action');
select throws_ok($$select private.assert_romantic_action_enabled('super_nkusiimye', 'teen')$$, '42501', null, 'a false Super Nkusiimye flag denies the server action');
select throws_ok($$select private.assert_romantic_action_enabled('dating_like', 'teen-future-mode')$$, '42501', null, 'all teen mode names fail closed, not only the current mode');
select throws_ok($$update private.product_feature_gates set enabled = true where feature_key = 'dating_like' and audience_mode = 'teen'$$, '23514', null, 'the teen feature flag constraint cannot be changed to true');
select ok(not has_function_privilege('authenticated', 'private.assert_romantic_action_enabled(text,text)', 'EXECUTE'), 'the internal romantic guard is not callable as a client RPC');
select is(
  (select count(*)::int from pg_catalog.pg_proc as procedure_row join pg_catalog.pg_namespace as schema_row on schema_row.oid = procedure_row.pronamespace where schema_row.nspname = 'public' and procedure_row.proname ~ '^(dating_|romantic_|swipe_|like_|match_|super_nkusiimye)'),
  0,
  'no public romantic action endpoint exists in this build'
);

select * from finish();
rollback;
