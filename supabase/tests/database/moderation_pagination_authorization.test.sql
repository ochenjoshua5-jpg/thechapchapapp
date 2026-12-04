begin;
create extension if not exists pgtap with schema extensions;

-- Synthetic identities only. d01 is a moderator; d02 is a reporter/subject; d03 is an ordinary user.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000a01','authenticated','authenticated','mq-mod@example.test','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb),
  ('00000000-0000-4000-8000-000000000a02','authenticated','authenticated','mq-reporter@example.test','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb),
  ('00000000-0000-4000-8000-000000000a03','authenticated','authenticated','mq-plain@example.test','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb);

update public.profiles set account_status = 'active', display_name = 'Mod', campus_slug = 'bweyogerere'
  where user_id in ('00000000-0000-4000-8000-000000000a01','00000000-0000-4000-8000-000000000a02','00000000-0000-4000-8000-000000000a03');
insert into private.safety_moderators (user_id, role) values ('00000000-0000-4000-8000-000000000a01','moderator');

insert into public.community_posts (id, author_user_id, campus_slug, post_kind, body) values
  ('00000000-0000-4000-8000-000000000b01','00000000-0000-4000-8000-000000000a02','bweyogerere','text','Reported post one'),
  ('00000000-0000-4000-8000-000000000b02','00000000-0000-4000-8000-000000000a02','bweyogerere','text','Reported post two');

-- Eight reports, oldest first, with mixed status and target types, to exercise filters and paging.
insert into public.safety_reports (report_id, reporter_user_id, target_type, target_id, subject_user_id, category, status, created_at) values
  ('00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000a03','post','00000000-0000-4000-8000-000000000b01','00000000-0000-4000-8000-000000000a02','spam','open', '2026-11-01T10:00:00Z'),
  ('00000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000a03','profile','00000000-0000-4000-8000-000000000a02','00000000-0000-4000-8000-000000000a02','harassment','open', '2026-11-01T10:00:01Z'),
  ('00000000-0000-4000-8000-000000000c03','00000000-0000-4000-8000-000000000a03','post','00000000-0000-4000-8000-000000000b02','00000000-0000-4000-8000-000000000a02','spam','dismissed', '2026-11-01T10:00:02Z'),
  ('00000000-0000-4000-8000-000000000c04','00000000-0000-4000-8000-000000000a03','post','00000000-0000-4000-8000-000000000b01','00000000-0000-4000-8000-000000000a02','spam','open', '2026-11-01T10:00:03Z'),
  ('00000000-0000-4000-8000-000000000c05','00000000-0000-4000-8000-000000000a03','profile','00000000-0000-4000-8000-000000000a02','00000000-0000-4000-8000-000000000a02','harassment','open', '2026-11-01T10:00:04Z'),
  ('00000000-0000-4000-8000-000000000c06','00000000-0000-4000-8000-000000000a03','post','00000000-0000-4000-8000-000000000b02','00000000-0000-4000-8000-000000000a02','spam','actioned', '2026-11-01T10:00:05Z'),
  ('00000000-0000-4000-8000-000000000c07','00000000-0000-4000-8000-000000000a03','post','00000000-0000-4000-8000-000000000b01','00000000-0000-4000-8000-000000000a02','spam','open', '2026-11-01T10:00:06Z'),
  ('00000000-0000-4000-8000-000000000c08','00000000-0000-4000-8000-000000000a03','profile','00000000-0000-4000-8000-000000000a02','00000000-0000-4000-8000-000000000a02','harassment','open', '2026-11-01T10:00:07Z');

-- Enough reports to exceed the old 50-row cap as well.
insert into public.safety_reports (reporter_user_id, target_type, target_id, subject_user_id, category, status, created_at)
select '00000000-0000-4000-8000-000000000a03', 'profile', '00000000-0000-4000-8000-000000000a02', '00000000-0000-4000-8000-000000000a02', 'spam', 'open',
       '2026-10-01T00:00:00Z'::timestamptz + (g || ' minutes')::interval
  from generate_series(1, 60) g;

select plan(26);

create temp table expected as
  select count(*)::int as open_count, min(created_at) as oldest_open_at from public.safety_reports where status = 'open';
grant select on expected to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000a03',true);
select throws_ok($$select public.list_safety_reports('open')$$, '42501', 'Authorized safety moderator required.', 'a non-moderator cannot list the queue');
select throws_ok($$select public.inspect_safety_report_content('00000000-0000-4000-8000-000000000c01')$$, '42501', 'Authorized safety moderator required.', 'a non-moderator cannot inspect content');
select throws_ok($$select public.review_safety_report('00000000-0000-4000-8000-000000000c01','dismiss')$$, '42501', 'Authorized safety moderator required.', 'a non-moderator cannot review');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000a01',true);
select throws_ok($$select public.list_safety_reports('bogus')$$, '22023', 'Invalid moderation queue filter.', 'an unknown status filter is rejected');
select throws_ok($$select public.list_safety_reports('open', 'account')$$, '22023', 'Invalid moderation queue filter.', 'an unknown type filter is rejected');
select throws_ok($$select public.list_safety_reports('open', null, now(), null)$$, '22023', 'Invalid queue cursor.', 'a half-specified cursor is rejected');

-- Page through all open reports with page size 10. Each page should be non-overlapping and oldest first.
select is((select jsonb_array_length(public.list_safety_reports('open', null, null, null, 10) -> 'reports')), 10, 'the first page returns the requested size');
select is((select (public.list_safety_reports('open', null, null, null, 10) ->> 'hasMore')::boolean), true, 'a full first page reports more history');

create temp table page_one as select public.list_safety_reports('open', null, null, null, 10) as payload;
select is((select (payload -> 'reports' -> 0 ->> 'createdAt')::timestamptz from page_one), (select oldest_open_at from expected), 'the queue starts at the oldest open report');
select is((select (payload -> 'nextCursor' ->> 'reportId') from page_one), (select payload -> 'reports' -> 9 ->> 'reportId' from page_one), 'the cursor points at the last returned report');

create temp table page_two as
  select public.list_safety_reports('open', null, (select (payload -> 'nextCursor' ->> 'createdAt')::timestamptz from page_one),
                                    (select (payload -> 'nextCursor' ->> 'reportId')::uuid from page_one), 10) as payload;
select is((select jsonb_array_length(payload -> 'reports') from page_two), 10, 'the second page returns the next block');
select is(
  (select count(*)::int from (
     select item ->> 'reportId' from page_one, jsonb_array_elements(payload -> 'reports') item
     intersect
     select item ->> 'reportId' from page_two, jsonb_array_elements(payload -> 'reports') item
  ) overlap),
  0,
  'pages do not overlap');

-- Walk the whole backlog and confirm nothing is skipped or duplicated, including past the old 50-row cap.
create temp table walked (report_id text, page int);
do $$
declare
  v_cursor_at timestamptz := null;
  v_cursor_id uuid := null;
  v_payload jsonb;
  v_page int := 0;
begin
  loop
    v_page := v_page + 1;
    v_payload := public.list_safety_reports('open', null, v_cursor_at, v_cursor_id, 25);
    insert into walked select item ->> 'reportId', v_page from jsonb_array_elements(v_payload -> 'reports') item;
    exit when not (v_payload ->> 'hasMore')::boolean;
    v_cursor_at := (v_payload -> 'nextCursor' ->> 'createdAt')::timestamptz;
    v_cursor_id := (v_payload -> 'nextCursor' ->> 'reportId')::uuid;
  end loop;
end $$;
select is((select count(*)::int from walked), (select open_count from expected), 'the full open backlog is reachable across pages');
select is((select count(distinct report_id)::int from walked), (select count(*)::int from walked), 'no report repeats across pages');
select ok((select count(*) > 50 from walked), 'paging goes beyond the old 50-report single-page cap');

-- Type filter narrows results and still pages correctly.
select is(
  (select bool_and(item ->> 'targetType' = 'profile') from jsonb_array_elements(public.list_safety_reports('open', 'profile', null, null, 50) -> 'reports') item),
  true,
  'a type filter returns only matching reports');

-- Status 'all' returns every status, including dismissed and actioned rows.
select ok((select count(*) >= 8 from jsonb_array_elements(public.list_safety_reports('all', null, null, null, 50) -> 'reports')), 'the all filter includes actioned and dismissed reports');

-- Each queue read is audited, and never stores evidence in the audit row.

-- Inspect: posts return body; profiles return safe fields; both are audited.
select is(public.inspect_safety_report_content('00000000-0000-4000-8000-000000000c01') ->> 'body', 'Reported post one', 'a moderator can inspect a reported post');
select is((public.inspect_safety_report_content('00000000-0000-4000-8000-000000000c02') -> 'profile' ->> 'displayName'), 'Mod', 'a moderator can inspect a reported profile');
select is((public.inspect_safety_report_content('00000000-0000-4000-8000-000000000c02') -> 'profile') ? 'email', false, 'profile inspection never exposes an email');

-- Resolution notifies the reporter with a safety_update that names neither the subject nor the content.
select lives_ok($$select public.review_safety_report('00000000-0000-4000-8000-000000000c01', 'remove_content')$$, 'a moderator can resolve a report');

reset role;
select is((select count(*)::int from public.community_notifications where user_id = '00000000-0000-4000-8000-000000000a03' and kind = 'safety_update' and target_route = 'safety'), 1, 'the reporter receives one safety_update');
select is((select body from public.community_notifications where user_id = '00000000-0000-4000-8000-000000000a03' and kind = 'safety_update' limit 1) like '%Reported%', false, 'the safety_update body never names the content');
select ok((select count(*) > 0 from private.safety_audit_log where action = 'report_queue_viewed' and actor_user_id = '00000000-0000-4000-8000-000000000a01'), 'queue reads are audited for the moderator');
select is((select count(*)::int from private.safety_audit_log where action = 'report_queue_viewed' and metadata ? 'body'), 0, 'queue audit rows never store post text');
select is((select count(*)::int from private.safety_audit_log where action = 'report_content_viewed' and report_id = '00000000-0000-4000-8000-000000000c02'), 2, 'each profile inspection is audited (two calls made above)');
select * from finish();
rollback;
