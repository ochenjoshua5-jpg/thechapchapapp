begin;

create extension if not exists pgtap with schema extensions;

-- All identities below are synthetic, local-only authorization fixtures.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data
) values
  ('00000000-0000-4000-8000-000000000071', 'authenticated', 'authenticated', 'day7-viewer@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000072', 'authenticated', 'authenticated', 'day7-visible-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000073', 'authenticated', 'authenticated', 'day7-blocked-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000074', 'authenticated', 'authenticated', 'day7-blocking-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000075', 'authenticated', 'authenticated', 'day7-hidden-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000076', 'authenticated', 'authenticated', 'day7-suspended-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

update public.profiles
   set campus_slug = 'namugongo', profile_visibility = 'restricted', account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000071';
update public.profiles
   set campus_slug = 'bweyogerere', profile_visibility = 'campus', account_status = 'active'
 where user_id in (
   '00000000-0000-4000-8000-000000000072',
   '00000000-0000-4000-8000-000000000073',
   '00000000-0000-4000-8000-000000000074'
 );
update public.profiles
   set campus_slug = 'bweyogerere', profile_visibility = 'restricted', account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000075';
update public.profiles
   set campus_slug = 'bweyogerere', profile_visibility = 'campus', account_status = 'suspended'
 where user_id = '00000000-0000-4000-8000-000000000076';

-- Remove the six static migration samples so this test's cursor counts stay isolated.
delete from public.interest_groups
 where id in (
   'bweyogerere-study-sprint', 'bweyogerere-weekend-football',
   'namugongo-creative-corner', 'namugongo-board-games',
   'lugazi-green-steps', 'lugazi-code-and-create'
 );

insert into public.interest_groups (
  id, title, summary, campus_slug, interest_slugs, created_by_user_id, moderation_status
) values
  ('day7-visible-a', 'A Study Circle', 'Approved study group.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000072', 'approved'),
  ('day7-visible-b', 'B Music Group', 'Approved music group.', 'bweyogerere', array['music'], '00000000-0000-4000-8000-000000000072', 'approved'),
  ('day7-visible-c', 'C Football Group', 'Approved football group.', 'bweyogerere', array['football'], '00000000-0000-4000-8000-000000000072', 'approved'),
  ('day7-blocked-outbound', 'Blocked by viewer', 'Must not appear.', 'bweyogerere', array['music'], '00000000-0000-4000-8000-000000000073', 'approved'),
  ('day7-blocked-inbound', 'Author blocks viewer', 'Must not appear.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000074', 'approved'),
  ('day7-hidden-profile', 'Hidden profile group', 'Must not appear.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000075', 'approved'),
  ('day7-suspended-profile', 'Suspended profile group', 'Must not appear.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000076', 'approved'),
  ('day7-pending-content', 'Pending content group', 'Must not appear.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000072', 'pending'),
  ('day7-hidden-content', 'Hidden content group', 'Must not appear.', 'bweyogerere', array['reading'], '00000000-0000-4000-8000-000000000072', 'hidden'),
  ('day7-lugazi-only', 'Lugazi Learning Circle', 'Approved Lugazi group.', 'lugazi', array['reading'], null, 'approved')
on conflict (id) do nothing;

insert into public.group_memberships (group_id, member_user_id, membership_status) values
  ('day7-visible-a', '00000000-0000-4000-8000-000000000071', 'active'),
  ('day7-visible-a', '00000000-0000-4000-8000-000000000072', 'active')
on conflict (group_id, member_user_id) do nothing;

-- Existing blocks are seeded as trusted fixtures. Day 12 removes direct client table writes;
-- those are tested as denied below.
insert into public.user_blocks (blocker_user_id, blocked_user_id) values
  ('00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-000000000073'),
  ('00000000-0000-4000-8000-000000000074', '00000000-0000-4000-8000-000000000071')
on conflict (blocker_user_id, blocked_user_id) do nothing;

select plan(32);

set local role anon;
select throws_ok(
  $$select public.discover_community('bweyogerere', null, null, 2)$$,
  '42501', null,
  'anonymous users cannot call community discovery'
);
select throws_ok(
  $$select * from public.interest_groups$$,
  '42501', null,
  'anonymous users cannot read the underlying group table'
);
select throws_ok(
  $$select * from public.group_memberships$$,
  '42501', null,
  'anonymous users cannot read group membership rows'
);
select throws_ok(
  $$select * from public.profiles$$,
  '42501', null,
  'anonymous users cannot read private campus profiles'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';

select is((select count(*)::int from public.profiles), 1, 'a signed-in viewer can read only their own profile row');
select is((select campus_slug from public.profiles), 'namugongo', 'the viewer sees only their own campus value');
select is((select count(*)::int from public.group_memberships), 1, 'a viewer can read only their own group membership');
select throws_ok(
  $$insert into public.user_blocks (blocker_user_id, blocked_user_id)
    values ('00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-000000000073')$$,
  '42501', null,
  'a viewer cannot bypass validated block writes through the table'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000074';
select throws_ok(
  $$insert into public.user_blocks (blocker_user_id, blocked_user_id)
    values ('00000000-0000-4000-8000-000000000074', '00000000-0000-4000-8000-000000000071')$$,
  '42501', null,
  'another user cannot bypass validated block writes through the table'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
select is((select count(*)::int from public.user_blocks), 1, 'a viewer sees their outgoing block but not blocks received');
select throws_ok(
  $$select * from public.interest_groups$$,
  '42501', null,
  'authenticated clients cannot bypass the filtered discovery RPC'
);
select throws_ok(
  $$insert into public.group_memberships (group_id, member_user_id) values ('day7-visible-b', '00000000-0000-4000-8000-000000000071')$$,
  '42501', null,
  'membership changes are not exposed as an unreviewed direct write'
);

select is(
  jsonb_array_length(public.discover_community('bweyogerere', null, null, 2) -> 'items'),
  2,
  'the first stable page returns exactly the requested number of visible items'
);
select is(
  public.discover_community('bweyogerere', null, null, 2) -> 'items' -> 0 ->> 'title',
  'A Study Circle',
  'the first page starts with the alphabetical first eligible group'
);
select ok(
  public.discover_community('bweyogerere', null, null, 2) ->> 'nextCursor' is not null,
  'a next cursor is returned when more visible groups remain'
);
select is(
  (
    with first_page as (
      select public.discover_community('bweyogerere', null, null, 2) as page
    )
    select jsonb_array_length(
      public.discover_community('bweyogerere', null, first_page.page ->> 'nextCursor', 2) -> 'items'
    )
    from first_page
  ),
  1,
  'the second keyset page contains only the remaining eligible group'
);
select is(
  (
    with first_page as (
      select public.discover_community('bweyogerere', null, null, 2) as page
    )
    select public.discover_community('bweyogerere', null, first_page.page ->> 'nextCursor', 2) -> 'items' -> 0 ->> 'title'
    from first_page
  ),
  'C Football Group',
  'the second page continues at the next deterministic title/id key'
);
select ok(
  (
    with first_page as (
      select public.discover_community('bweyogerere', null, null, 2) as page
    ),
    second_page as (
      select public.discover_community('bweyogerere', null, first_page.page ->> 'nextCursor', 2) as page
      from first_page
    ),
    page_ids as (
      select expanded.item ->> 'id' as id
        from first_page cross join lateral jsonb_array_elements(first_page.page -> 'items') as expanded(item)
      union all
      select expanded.item ->> 'id' as id
        from second_page cross join lateral jsonb_array_elements(second_page.page -> 'items') as expanded(item)
    )
    select count(*) = count(distinct id) from page_ids
  ),
  'there are no duplicate group IDs across adjacent pages'
);
select is(
  (
    with first_page as (
      select public.discover_community('bweyogerere', null, null, 2) as page
    )
    select public.discover_community('bweyogerere', null, first_page.page ->> 'nextCursor', 2) ->> 'nextCursor'
    from first_page
  ),
  null,
  'the final page has no next cursor'
);
select ok(
  not exists (
    select 1
      from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 20) -> 'items') as item(value)
     where item.value ->> 'campusSlug' is distinct from 'bweyogerere'
  ),
  'a campus filter returns only groups from the selected campus'
);
select is(
  public.discover_community('bweyogerere', 'music', null, 20) -> 'items' -> 0 ->> 'id',
  'day7-visible-b',
  'an interest filter returns only a matching approved group'
);
select ok(
  not exists (
    select 1
      from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 20) -> 'items') as item(value)
     where item.value ->> 'id' in ('day7-blocked-outbound', 'day7-blocked-inbound')
  ),
  'groups from users blocked in either direction are excluded before ordering'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 20) -> 'items') as item(value)
     where item.value ->> 'id' = 'day7-hidden-profile'
  ),
  'groups owned by restricted/hidden profiles are excluded'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 20) -> 'items') as item(value)
     where item.value ->> 'id' = 'day7-suspended-profile'
  ),
  'groups owned by suspended profiles are excluded'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 20) -> 'items') as item(value)
     where item.value ->> 'id' = 'day7-pending-content'
  ),
  'pending content is excluded'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.discover_community('bweyogerere', null, null, 20) -> 'items') as item(value)
     where item.value ->> 'id' = 'day7-hidden-content'
  ),
  'hidden content is excluded'
);
select is(
  (
    select array_agg(key_name order by key_name)
      from jsonb_object_keys(public.discover_community('bweyogerere', null, null, 20) -> 'items' -> 0) as keys(key_name)
  ),
  array['campusSlug', 'id', 'interestSlugs', 'kind', 'summary', 'title']::text[],
  'the public DTO contains only the explicit group allow-list'
);
select ok(
  not (
    public.discover_community('bweyogerere', null, null, 20) -> 'items' -> 0
      ?| array[
        'userId', 'user_id', 'authorId', 'author_id', 'created_by_user_id', 'displayName',
        'dateOfBirth', 'date_of_birth', 'phone', 'email', 'studentId', 'student_id',
        'preciseLocation', 'precise_location', 'creatorCampus', 'profileCampus',
        'attractivenessScore', 'attractiveness_score', 'romanticCompatibility', 'romantic_compatibility'
      ]
  ),
  'the DTO omits private contact, school ID, exact DOB, profile campus, precise location, and romantic/attractiveness fields'
);
select is(
  jsonb_array_length(public.discover_community('lugazi', null, null, 20) -> 'items'),
  1,
  'a user may explicitly browse approved group cards for the requested public campus without seeing member profiles'
);
select throws_ok(
  $$select public.discover_community('another-campus', null, null, 20)$$,
  '22023', null,
  'unknown campus filters are rejected'
);
select throws_ok(
  pg_catalog.format(
    'select public.discover_community(%L, null, %L, 2)',
    'lugazi',
    public.discover_community('bweyogerere', null, null, 2) ->> 'nextCursor'
  ),
  '22023', null,
  'a cursor cannot be reused with a different campus filter'
);
select throws_ok(
  $$select public.discover_community('bweyogerere', null, null, 0)$$,
  '22023', null,
  'page size is bounded and validated'
);

select * from finish();
rollback;
