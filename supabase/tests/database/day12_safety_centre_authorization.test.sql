begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic identities only. Two same-campus people exercise reporting/blocking; the fifth is
-- cross-campus and must not be addressable through the profile safety API.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data
) values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'day12-reporter@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'day12-subject@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000103', 'authenticated', 'authenticated', 'day12-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000104', 'authenticated', 'authenticated', 'day12-moderator@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000105', 'authenticated', 'authenticated', 'day12-cross-campus@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

update public.profiles
   set campus_slug = case when user_id = '00000000-0000-4000-8000-000000000105' then 'lugazi' else 'bweyogerere' end,
       onboarding_step = 'welcome',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       display_name = case user_id
         when '00000000-0000-4000-8000-000000000101' then 'Day12 Reporter'
         when '00000000-0000-4000-8000-000000000102' then 'Day12 Subject'
         when '00000000-0000-4000-8000-000000000103' then 'Day12 Author'
         when '00000000-0000-4000-8000-000000000104' then 'Day12 Moderator'
         else 'Day12 Cross Campus'
       end,
       onboarding_completed_at = now(),
       profile_visibility = 'campus',
       account_status = 'active'
 where user_id in (
   '00000000-0000-4000-8000-000000000101',
   '00000000-0000-4000-8000-000000000102',
   '00000000-0000-4000-8000-000000000103',
   '00000000-0000-4000-8000-000000000104',
   '00000000-0000-4000-8000-000000000105'
 );

insert into public.community_posts (
  id, author_user_id, campus_slug, post_kind, body, moderation_state, created_at, updated_at, moderated_at
) values
  ('00000000-0000-4000-8000-000000000901', '00000000-0000-4000-8000-000000000102', 'bweyogerere', 'text', 'Reported text post.', 'approved', '2026-11-29T12:30:00Z', '2026-11-29T12:30:00Z', '2026-11-29T12:30:00Z'),
  ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000102', 'bweyogerere', 'poll', 'Reported poll post?', 'approved', '2026-11-29T13:00:00Z', '2026-11-29T13:00:00Z', '2026-11-29T13:00:00Z'),
  ('00000000-0000-4000-8000-000000000903', '00000000-0000-4000-8000-000000000103', 'bweyogerere', 'text', 'Unrelated campus post.', 'approved', '2026-11-29T13:30:00Z', '2026-11-29T13:30:00Z', '2026-11-29T13:30:00Z')
on conflict (id) do nothing;

insert into public.community_poll_options (id, post_id, position, option_text) values
  ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000902', 1, 'Option one'),
  ('00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-000000000902', 2, 'Option two')
on conflict (post_id, position) do nothing;

insert into public.interest_groups (
  id, title, summary, campus_slug, interest_slugs, created_by_user_id, moderation_status
) values
  ('day12-authored-group', 'Day12 authored group', 'Synthetic moderated group fixture.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000103', 'approved'),
  ('bweyogerere-weekend-football', 'Synthetic curated group', 'Test-only curated group fixture.', 'bweyogerere', array['football'], null, 'approved')
on conflict (id) do nothing;

insert into public.community_connection_requests (
  request_id, requester_user_id, recipient_user_id, status, created_at, updated_at, responded_at
) values (
  '00000000-0000-4000-8000-000000000502',
  '00000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000102',
  'accepted', now(), now(), now()
)
on conflict (requester_user_id, recipient_user_id) do nothing;

-- A stored success response must not outlive the relationship after a block clears it.
insert into public.community_connection_idempotency (
  actor_user_id, idempotency_key, operation, payload_id, request_id, result_status
) values (
  '00000000-0000-4000-8000-000000000102',
  '00000000-0000-4000-8000-000000000551',
  'accept',
  '00000000-0000-4000-8000-000000000502',
  '00000000-0000-4000-8000-000000000502',
  'accepted'
)
on conflict (actor_user_id, idempotency_key) do nothing;

select plan(85);

select is(
  (select count(*)::int from private.safety_moderators),
  0,
  'the migration provisions no moderator identities'
);

set local role anon;
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'spam', null, false)$$, '42501', null, 'anonymous users cannot submit reports');
select throws_ok($$select public.get_my_safety_centre()$$, '42501', null, 'anonymous users cannot read reporter status');
select throws_ok($$select public.get_safety_review_queue()$$, '42501', null, 'anonymous users cannot read moderator evidence');
select throws_ok($$select * from public.safety_reports$$, '42501', null, 'anonymous users cannot scan report evidence');
select throws_ok($$insert into public.safety_reports (reporter_user_id, target_type, target_id, category) values ('00000000-0000-4000-8000-000000000101', 'profile', '00000000-0000-4000-8000-000000000102', 'spam')$$, '42501', null, 'anonymous users cannot write report evidence');
select throws_ok($$select * from private.safety_moderators$$, '42501', null, 'anonymous users cannot read moderator assignments');
select throws_ok($$select * from private.safety_audit_log$$, '42501', null, 'anonymous users cannot read the safety audit');
select throws_ok($$insert into public.user_blocks (blocker_user_id, blocked_user_id) values ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000102')$$, '42501', null, 'anonymous users cannot write blocks directly');
select ok(not has_function_privilege('anon', 'public.assign_safety_moderator(uuid,text)', 'EXECUTE'), 'anonymous users cannot assign moderators');
select ok(not has_function_privilege('anon', 'public.review_safety_report(uuid,text,text)', 'EXECUTE'), 'anonymous users cannot invoke review actions');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';

select throws_ok($$select public.get_safety_target_capabilities('profile', '00000000-0000-4000-8000-000000000101')$$, '42501', null, 'users cannot report or block themselves');
select throws_ok($$select public.get_safety_target_capabilities('profile', '00000000-0000-4000-8000-000000000105')$$, '42501', null, 'profile safety actions cannot address another campus');
select is(public.get_safety_target_capabilities('group', 'bweyogerere-weekend-football') ->> 'canBlock', 'false', 'platform-curated groups have no blockable person');
select is(public.get_safety_target_capabilities('group', 'day12-authored-group') ->> 'canBlock', 'true', 'an eligible authored group can offer a block option');
select is(public.get_safety_target_capabilities('post', '00000000-0000-4000-8000-000000000901') ->> 'canBlock', 'true', 'an eligible same-campus post resolves to a blockable person');
select throws_ok($$select public.create_safety_report('profile', '00000000-0000-4000-8000-000000000101', 'spam', null, false)$$, '42501', null, 'self-reporting is rejected');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'invalid', null, false)$$, '22023', null, 'report categories use a server-side allowlist');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'other', repeat('x', 501), false)$$, '22023', null, 'report details are length-limited server-side');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'other', E'\nleading', false)$$, '22023', null, 'leading newline rejected before trimming');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'other', E'inside\ttext', false)$$, '22023', null, 'tab rejected');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'other', E'trailing\r', false)$$, '22023', null, 'trailing carriage return rejected');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'other', 'a' || chr(127) || 'b', false)$$, '22023', null, 'delete control rejected');
select throws_ok($$select public.create_safety_report('post', '00000000-0000-4000-8000-000000000901', 'other', 'a' || chr(133) || 'b', false)$$, '22023', null, 'C1 control rejected');
select set_config(
  'day12.report_result',
  public.create_safety_report(
    'post', '00000000-0000-4000-8000-000000000901', 'harassment', 'Private report evidence for test.', false
  )::text,
  true
);
select is(current_setting('day12.report_result')::jsonb ->> 'status', 'open', 'valid reports are recorded with private open status');
select is(current_setting('day12.report_result')::jsonb ->> 'blocked', 'false', 'report submission does not claim an unrequested block');
select is(jsonb_array_length(public.get_my_safety_centre() -> 'reports'), 1, 'the reporter can list their own report status');
select ok(public.get_my_safety_centre()::text not like '%Private report evidence%', 'reporter status never includes report evidence');
select ok(public.get_my_safety_centre()::text not like '%targetId%', 'reporter status never includes target identifiers');
select throws_ok($$select * from public.safety_reports$$, '42501', null, 'authenticated users cannot read the private report table');
select throws_ok($$insert into public.safety_reports (reporter_user_id, target_type, target_id, category) values (auth.uid(), 'profile', '00000000-0000-4000-8000-000000000102', 'spam')$$, '42501', null, 'authenticated users cannot bypass report validation');
select throws_ok($$select public.get_safety_review_queue()$$, '42501', null, 'unassigned users cannot read the moderator queue');
select throws_ok($$select public.assign_safety_moderator('00000000-0000-4000-8000-000000000104', 'moderator')$$, '42501', null, 'authenticated users cannot assign moderator roles');
select throws_ok($$select public.review_safety_report((current_setting('day12.report_result')::jsonb ->> 'reportId')::uuid, 'dismiss', null)$$, '42501', null, 'unassigned users cannot review reports');
select ok(has_function_privilege('authenticated', 'public.get_safety_review_queue(text,integer)', 'EXECUTE'), 'authenticated role can reach the moderator gate but must pass in-function authorization');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000102';
select is(jsonb_array_length(public.get_my_safety_centre() -> 'reports'), 0, 'a reported person cannot see another users report status');
select throws_ok($$select public.get_safety_review_queue()$$, '42501', null, 'the reported person cannot read moderator evidence');

reset role;
set local role service_role;
set local request.jwt.claim.role = 'service_role';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000104';
select is(public.assign_safety_moderator('00000000-0000-4000-8000-000000000104', 'moderator') ->> 'assigned', 'true', 'only the trusted service role can provision a moderator');
select ok(not has_function_privilege('service_role', 'public.get_safety_review_queue(text,integer)', 'EXECUTE'), 'service role does not receive report-evidence queue access');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000104';
select is(jsonb_array_length(public.get_safety_review_queue() -> 'reports'), 1, 'an assigned moderator can load the review queue');
select is(
  public.get_safety_review_queue() -> 'reports' -> 0 ->> 'details',
  'Private report evidence for test.',
  'only the moderator evidence projection includes reporter details'
);
select is(
  public.get_safety_review_queue() -> 'reports' -> 0 ->> 'reporterUserId',
  '00000000-0000-4000-8000-000000000101',
  'moderator evidence includes the reporter identity only behind the moderator gate'
);
select is(jsonb_array_length(public.get_my_safety_centre() -> 'reports'), 0, 'moderator status view still contains only the moderators own reports');
select throws_ok($$select public.get_safety_review_queue('pending', 30)$$, '22023', null, 'moderator queue filters use a closed status allowlist');
select throws_ok($$select public.get_safety_review_queue('open', 51)$$, '22023', null, 'moderator queue page size is bounded');
select is(
  public.review_safety_report((current_setting('day12.report_result')::jsonb ->> 'reportId')::uuid, 'dismiss', 'Reviewed by synthetic moderator.') ->> 'status',
  'dismissed',
  'authorized moderators can dismiss a report'
);
select throws_ok($$select public.review_safety_report((current_setting('day12.report_result')::jsonb ->> 'reportId')::uuid, 'dismiss', null)$$, '23505', null, 'a reviewed report cannot be actioned twice');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(
  public.get_my_safety_centre() -> 'reports' -> 0 ->> 'status',
  'dismissed',
  'reporters can see their own updated status without moderator notes'
);
select ok(public.get_my_safety_centre()::text not like '%Reviewed by synthetic moderator%', 'moderator notes never enter the reporter projection');
select set_config(
  'day12.group_report_result',
  public.create_safety_report(
    'group', 'day12-authored-group', 'inappropriate_content', 'Private group removal evidence.', false
  )::text,
  true
);
select is(current_setting('day12.group_report_result')::jsonb ->> 'status', 'open', 'a group report is stored with private open status');
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000104';
select is(jsonb_array_length(public.get_safety_review_queue() -> 'reports'), 1, 'the moderator queue returns only the new open report');
select is(public.get_safety_review_queue() -> 'reports' -> 0 ->> 'details', 'Private group removal evidence.', 'the group report details remain moderator-only');
select is(
  public.review_safety_report((current_setting('day12.group_report_result')::jsonb ->> 'reportId')::uuid, 'remove_content', 'Synthetic review removed the group.') ->> 'status',
  'actioned',
  'authorized moderators can remove reported group content'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 50) -> 'items') as group_row
     where group_row ->> 'id' = 'day12-authored-group'
  ),
  'removed group content is no longer returned by Discover'
);
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(
  (select report_row ->> 'status'
     from jsonb_array_elements(public.get_my_safety_centre() -> 'reports') as report_row
    where report_row ->> 'reportId' = (current_setting('day12.group_report_result')::jsonb ->> 'reportId')),
  'actioned',
  'the reporter can see that group report was actioned without moderator notes'
);
select ok(public.get_my_safety_centre()::text not like '%Synthetic review removed the group%', 'moderator review notes remain private from the reporter');
select set_config(
  'day12.report_with_block',
  public.create_safety_report(
    'profile', '00000000-0000-4000-8000-000000000103', 'spam', null, true
  )::text,
  true
);
select is(current_setting('day12.report_with_block')::jsonb ->> 'blocked', 'true', 'report submission can atomically include a requested block');
select ok(
  exists (
    select 1 from public.user_blocks
     where blocker_user_id = auth.uid()
       and blocked_user_id = '00000000-0000-4000-8000-000000000103'
  ),
  'the optional report block is persisted through the validated block path'
);
select is(public.unblock_safety_user('00000000-0000-4000-8000-000000000103') ->> 'unblocked', 'true', 'the reporter can undo an optional block');
select is(
  public.get_campus_feed(null, 1) -> 'items' -> 0 ->> 'id',
  '00000000-0000-4000-8000-000000000903',
  'the feed cursor starts from the newest visible post'
);
select set_config('day12.feed_cursor', public.get_campus_feed(null, 1) ->> 'nextCursor', true);
select ok(current_setting('day12.feed_cursor') <> '', 'the first feed page provides a continuation cursor');
reset role;
-- Simulate a block recorded by the Day 7 API before this migration; the Day 12 block RPC must
-- still clear any relationship rows that were created or imported later.
insert into public.user_blocks (blocker_user_id, blocked_user_id)
values ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000102')
on conflict (blocker_user_id, blocked_user_id) do nothing;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(public.block_safety_target('profile', '00000000-0000-4000-8000-000000000102') ->> 'blocked', 'true', 'blocking uses the validated safety RPC and repairs pre-existing block relationships');
select is(
  public.get_my_safety_centre() -> 'blockedUsers' -> 0 ->> 'userId',
  '00000000-0000-4000-8000-000000000102',
  'the reporter can see their own block list'
);
select is(jsonb_array_length(public.get_my_community_connections() -> 'accepted'), 0, 'blocking clears an accepted community connection');
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.get_my_community_connections() -> 'candidates') as candidate
     where candidate ->> 'userId' = '00000000-0000-4000-8000-000000000102'
  ),
  'blocked people are excluded from community connection candidates'
);
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000102';
select throws_ok(
  $$select public.accept_community_connection('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000551')$$,
  '42501', null, 'a stale connection acceptance cannot revive a relationship cleared by block'
);
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(jsonb_array_length(public.get_campus_feed(null, 20) -> 'items'), 1, 'blocked authors are filtered from the feed before pagination');
select is(
  public.get_campus_feed(current_setting('day12.feed_cursor'), 20) -> 'items',
  '[]'::jsonb,
  'a stale feed cursor cannot reveal blocked posts on the next page'
);
select throws_ok(
  $$select public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'support', '00000000-0000-4000-8000-000000000952')$$,
  '42501', null, 'a blocked user cannot react through a stale post surface'
);
select throws_ok(
  $$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000953')$$,
  '42501', null, 'a blocked user cannot vote through a stale poll surface'
);
select throws_ok($$insert into public.user_blocks (blocker_user_id, blocked_user_id) values (auth.uid(), '00000000-0000-4000-8000-000000000103')$$, '42501', null, 'authenticated users cannot bypass block validation');
select is(public.unblock_safety_user('00000000-0000-4000-8000-000000000102') ->> 'unblocked', 'true', 'the owner can remove their own block');
select is(jsonb_array_length(public.get_my_safety_centre() -> 'blockedUsers'), 0, 'unblocked people leave the private block list');
select is(jsonb_array_length(public.get_campus_feed(null, 20) -> 'items'), 3, 'unblocking makes eligible same-campus posts visible again');
select is(jsonb_array_length(public.get_my_community_connections() -> 'accepted'), 0, 'unblocking does not restore a connection cleared by the block');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000102';
select is(
  public.accept_community_connection('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000551') ->> 'status',
  'rejected',
  'an old accept retry cannot replay success after a block clears the relationship'
);
select is(
  public.accept_community_connection('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000551') ->> 'idempotent',
  'true',
  'the invalidated connection response remains an idempotent rejected result'
);
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select set_config(
  'day12.suspension_report',
  public.create_safety_report(
    'profile', '00000000-0000-4000-8000-000000000103', 'bullying', 'Private account safety evidence.', false
  )::text,
  true
);
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000104';
select is(
  public.review_safety_report((current_setting('day12.suspension_report')::jsonb ->> 'reportId')::uuid, 'suspend_account', 'Synthetic account review.') ->> 'status',
  'actioned',
  'authorized moderators can suspend the reported account'
);
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';
select is(
  (select report_row ->> 'status'
     from jsonb_array_elements(public.get_my_safety_centre() -> 'reports') as report_row
    where report_row ->> 'reportId' = (current_setting('day12.suspension_report')::jsonb ->> 'reportId')),
  'actioned',
  'reporters can see a suspension report was actioned without seeing the moderator note'
);
select ok(public.get_my_safety_centre()::text not like '%Synthetic account review%', 'account review notes remain private from the reporter');
select is(jsonb_array_length(public.get_campus_feed(null, 20) -> 'items'), 2, 'suspended authors are removed from the approved feed');
select throws_ok($$select public.get_safety_target_capabilities('profile', '00000000-0000-4000-8000-000000000103')$$, '42501', null, 'suspended profiles are no longer valid safety targets');
reset role;
select is(
  (select count(*)::int from private.safety_audit_log
    where target_type = 'profile'
      and target_id = '00000000-0000-4000-8000-000000000103'
      and action in ('account_suspended', 'report_account_suspended')),
  2,
  'the account suspension and moderator decision are audited separately'
);
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000101';

do $test$
begin
  for i in 1..1 loop
    perform public.create_safety_report(
      'profile', '00000000-0000-4000-8000-000000000102', 'spam', 'Rate-limit fixture ' || i, false
    );
  end loop;
end;
$test$;
select throws_ok(
  $$select public.create_safety_report('profile', '00000000-0000-4000-8000-000000000102', 'spam', null, false)$$,
  'P0001', null, 'report creation is rate-limited per authenticated account'
);

reset role;
select ok(
  not has_function_privilege('anon', 'public.get_safety_review_queue(text,integer)', 'EXECUTE')
  and not has_function_privilege('service_role', 'public.get_safety_review_queue(text,integer)', 'EXECUTE'),
  'only authenticated callers can reach the in-function moderator queue gate'
);

select * from finish();
rollback;
