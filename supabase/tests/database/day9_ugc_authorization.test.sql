begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic identities only. The author and peer share Bweyogerere; the third user is in Lugazi.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data
) values
  ('00000000-0000-4000-8000-000000000091', 'authenticated', 'authenticated', 'day9-author@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000092', 'authenticated', 'authenticated', 'day9-peer@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000093', 'authenticated', 'authenticated', 'day9-cross-campus@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000094', 'authenticated', 'authenticated', 'day9-incomplete@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

update public.profiles
   set campus_slug = 'bweyogerere',
       onboarding_step = 'welcome',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       display_name = 'Day9 Author',
       onboarding_completed_at = now(),
       account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000091';
update public.profiles
   set campus_slug = 'bweyogerere',
       onboarding_step = 'welcome',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       display_name = 'Day9 Peer',
       onboarding_completed_at = now(),
       account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000092';
update public.profiles
   set campus_slug = 'lugazi',
       onboarding_step = 'welcome',
       consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1',
       consent_accepted_at = now(),
       display_name = 'Day9 Cross Campus',
       onboarding_completed_at = now(),
       account_status = 'active'
 where user_id = '00000000-0000-4000-8000-000000000093';

insert into public.community_posts (
  id, author_user_id, campus_slug, post_kind, body, moderation_state, created_at, updated_at, moderated_at
) values
  ('00000000-0000-4000-8000-000000000901', '00000000-0000-4000-8000-000000000091', 'bweyogerere', 'text', 'Fixture pending post.', 'pending', '2026-11-29T12:00:00Z', '2026-11-29T12:00:00Z', null),
  ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000091', 'bweyogerere', 'text', 'Fixture approved post.', 'approved', '2026-11-29T11:00:00Z', '2026-11-29T11:00:00Z', '2026-11-29T11:00:00Z'),
  ('00000000-0000-4000-8000-000000000903', '00000000-0000-4000-8000-000000000091', 'bweyogerere', 'text', 'Fixture rejected post.', 'rejected', '2026-11-29T10:00:00Z', '2026-11-29T10:00:00Z', '2026-11-29T10:00:00Z'),
  ('00000000-0000-4000-8000-000000000904', '00000000-0000-4000-8000-000000000091', 'bweyogerere', 'text', 'Fixture removed post.', 'removed', '2026-11-29T09:00:00Z', '2026-11-29T09:00:00Z', '2026-11-29T09:00:00Z'),
  ('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000091', 'bweyogerere', 'poll', 'Fixture approved poll?', 'approved', '2026-11-29T08:00:00Z', '2026-11-29T08:00:00Z', '2026-11-29T08:00:00Z'),
  ('00000000-0000-4000-8000-000000000906', '00000000-0000-4000-8000-000000000093', 'lugazi', 'text', 'Fixture Lugazi post.', 'approved', '2026-11-29T07:00:00Z', '2026-11-29T07:00:00Z', '2026-11-29T07:00:00Z'),
  ('00000000-0000-4000-8000-000000000907', '00000000-0000-4000-8000-000000000092', 'bweyogerere', 'text', 'Fixture peer post.', 'approved', '2026-11-29T06:00:00Z', '2026-11-29T06:00:00Z', '2026-11-29T06:00:00Z'),
  ('00000000-0000-4000-8000-000000000908', '00000000-0000-4000-8000-000000000091', 'bweyogerere', 'poll', 'Fixture pending poll?', 'pending', '2026-11-29T05:00:00Z', '2026-11-29T05:00:00Z', null)
on conflict (id) do nothing;

insert into public.community_poll_options (id, post_id, position, option_text) values
  ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000905', 1, 'Yes'),
  ('00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-000000000905', 2, 'No'),
  ('00000000-0000-4000-8000-000000000913', '00000000-0000-4000-8000-000000000908', 1, 'Maybe'),
  ('00000000-0000-4000-8000-000000000914', '00000000-0000-4000-8000-000000000908', 2, 'Not yet')
on conflict (id) do nothing;

select plan(88);

set local role anon;
select throws_ok($$select public.get_campus_feed(null, 20)$$, '42501', null, 'anonymous users cannot fetch the campus feed');
select throws_ok($$select public.create_community_post('Anonymous post', '00000000-0000-4000-8000-000000000921')$$, '42501', null, 'anonymous users cannot create posts');
select throws_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'support', '00000000-0000-4000-8000-000000000948')$$, '42501', null, 'anonymous users cannot react');
select throws_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000949')$$, '42501', null, 'anonymous users cannot vote');
select throws_ok($$select * from public.community_posts$$, '42501', null, 'anonymous users cannot scan posts');
select throws_ok($$select * from public.community_poll_options$$, '42501', null, 'anonymous users cannot scan poll options');
select throws_ok($$select * from public.community_post_reactions$$, '42501', null, 'anonymous users cannot scan reactions');
select throws_ok($$select * from public.community_poll_votes$$, '42501', null, 'anonymous users cannot scan votes');
select throws_ok($$select * from public.community_ugc_idempotency$$, '42501', null, 'anonymous users cannot read the replay ledger');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000091';

select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000901'), 1, 'author can read their own pending post');
select is((select count(*)::int from public.community_posts where id in ('00000000-0000-4000-8000-000000000903', '00000000-0000-4000-8000-000000000904')), 2, 'author can privately read their own rejected and removed posts');
select is((select count(*)::int from public.community_poll_options where post_id = '00000000-0000-4000-8000-000000000908'), 2, 'author can read options for their own pending poll');
select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000907'), 0, 'author cannot scan another author row directly');
select throws_ok($$insert into public.community_posts (author_user_id, campus_slug, post_kind, body) values ('00000000-0000-4000-8000-000000000091', 'bweyogerere', 'text', 'Direct write')$$, '42501', null, 'client cannot bypass the create-post RPC');
select throws_ok($$update public.community_posts set moderation_state = 'approved' where id = '00000000-0000-4000-8000-000000000901'$$, '42501', null, 'author cannot approve their own content');
select throws_ok($$insert into public.community_poll_options (post_id, position, option_text) values ('00000000-0000-4000-8000-000000000908', 3, 'Direct option')$$, '42501', null, 'client cannot bypass poll-option validation');
select throws_ok($$insert into public.community_post_reactions (post_id, actor_user_id, reaction_type) values ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000091', 'support')$$, '42501', null, 'client cannot write reaction rows directly');
select throws_ok($$insert into public.community_poll_votes (post_id, option_id, voter_user_id, idempotency_key) values ('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000091', '00000000-0000-4000-8000-000000000922')$$, '42501', null, 'client cannot write vote rows directly');
select throws_ok($$select public.ugc_private_actor_campus()$$, '42501', null, 'internal campus helper is not an exposed RPC');

select is(
  public.create_community_post('  A safe first post.  ', '00000000-0000-4000-8000-000000000923') ->> 'moderationState',
  'pending',
  'a new text post is created pending by default'
);
select is(
  public.create_community_post('A safe first post.', '00000000-0000-4000-8000-000000000923') ->> 'idempotent',
  'true',
  'retrying the same post request returns the previous result'
);
select is(
  (select count(*)::int from public.community_posts where author_user_id = auth.uid() and body = 'A safe first post.'),
  1,
  'same-key post retry creates no duplicate row'
);
select is(
  (select author_user_id::text from public.community_posts where body = 'A safe first post.'),
  auth.uid()::text,
  'post ownership is derived from the authenticated session'
);
select ok(
  exists (
    select 1 from public.community_posts
     where body = 'A safe first post.'
       and created_at is not null
       and updated_at is not null
       and moderated_at is null
  ),
  'new post timestamps are server-generated and moderation time remains empty while pending'
);
select throws_ok($$select public.create_community_post('Different body', '00000000-0000-4000-8000-000000000923')$$, '23505', null, 'an idempotency key cannot be reused with a different payload');
select throws_ok($$select public.create_community_post('   ', '00000000-0000-4000-8000-000000000924')$$, '22023', null, 'blank post text is rejected');
select throws_ok($$select public.create_community_post(pg_catalog.repeat('x', 1001), '00000000-0000-4000-8000-000000000925')$$, '22023', null, 'post text over 1000 characters is rejected');
select throws_ok($$select public.create_community_post('bad' || pg_catalog.chr(1) || 'text', '00000000-0000-4000-8000-000000000926')$$, '22023', null, 'post control characters are rejected');

select is(
  public.create_community_poll('What should we study?', array['Science', 'Reading'], '00000000-0000-4000-8000-000000000927') ->> 'moderationState',
  'pending',
  'a new poll is created pending by default'
);
select is(
  public.create_community_poll('What should we study?', array['Science', 'Reading'], '00000000-0000-4000-8000-000000000927') ->> 'idempotent',
  'true',
  'retrying the same poll request returns the previous result'
);
select is(
  (select count(*)::int
     from public.community_poll_options as option_row
     join public.community_posts as post on post.id = option_row.post_id
    where post.author_user_id = auth.uid() and post.body = 'What should we study?'),
  2,
  'poll retry creates exactly one pair of options'
);
select throws_ok($$select public.create_community_poll('Choose one', array['Only one'], '00000000-0000-4000-8000-000000000928')$$, '22023', null, 'polls require at least two options');
select throws_ok($$select public.create_community_poll('Choose one', array['1','2','3','4','5','6','7'], '00000000-0000-4000-8000-000000000929')$$, '22023', null, 'polls are limited to six options');
select throws_ok($$select public.create_community_poll('Choose one', array['Same','same'], '00000000-0000-4000-8000-000000000930')$$, '22023', null, 'poll options must be unique ignoring case');
select throws_ok($$select public.create_community_poll(pg_catalog.repeat('x', 501), array['A','B'], '00000000-0000-4000-8000-000000000931')$$, '22023', null, 'poll prompt over 500 characters is rejected');
select throws_ok($$select public.create_community_poll('Choose one', array['A',pg_catalog.repeat('x', 81)], '00000000-0000-4000-8000-000000000932')$$, '22023', null, 'poll option over 80 characters is rejected');
select throws_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000901', 'support', '00000000-0000-4000-8000-000000000933')$$, '42501', null, 'author cannot react to pending content');

select ok(
  not exists (
    select 1
      from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value)
     where item.value ->> 'id' in ('00000000-0000-4000-8000-000000000901')
        or item.value ->> 'body' in ('A safe first post.', 'What should we study?')
  ),
  'author-created pending text and poll are absent from the public feed'
);
select lives_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'support', '00000000-0000-4000-8000-000000000934')$$, 'author may react to an approved same-campus post');
select lives_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000935')$$, 'author may vote in an approved same-campus poll');
select is((select count(*)::int from public.community_post_reactions where actor_user_id = auth.uid()), 1, 'author can read only their own reaction row');
select is((select count(*)::int from public.community_poll_votes where voter_user_id = auth.uid()), 1, 'author can read only their own vote row');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000092';

select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000901'), 0, 'other user cannot read an author pending post');
select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000903'), 0, 'other user cannot read a rejected post');
select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000904'), 0, 'other user cannot read a removed post');
select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000902'), 0, 'other user uses the feed RPC instead of scanning base rows');
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value)
     where item.value ->> 'moderationState' <> 'approved'
  ),
  'every feed DTO has approved moderation state only'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value)
     where item.value ->> 'id' in (
       '00000000-0000-4000-8000-000000000901',
       '00000000-0000-4000-8000-000000000903',
       '00000000-0000-4000-8000-000000000904',
       '00000000-0000-4000-8000-000000000908'
     )
  ),
  'pending, rejected, and removed content never enters the public feed'
);
select ok(
  not (
    public.get_campus_feed(null, 50) -> 'items' -> 0
      ?| array['authorUserId', 'author_user_id', 'userId', 'campusSlug', 'reactionCount', 'voteCount']
  ),
  'public feed omits author identity, campus identity, and popularity counts'
);
select ok(
  exists (
    select 1
      from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value)
     where item.value ->> 'id' = '00000000-0000-4000-8000-000000000905'
       and jsonb_array_length(item.value -> 'options') = 2
  ),
  'approved poll DTO includes only its ordered options, not voters or counts'
);
select is(jsonb_array_length(public.get_campus_feed(null, 2) -> 'items'), 2, 'feed page respects the requested bounded size');
select ok(public.get_campus_feed(null, 2) ->> 'nextCursor' is not null, 'feed page returns a cursor when more approved content remains');
select ok(
  (
    with first_page as (
      select public.get_campus_feed(null, 2) as page
    ),
    second_page as (
      select public.get_campus_feed(first_page.page ->> 'nextCursor', 2) as page from first_page
    ),
    all_ids as (
      select item.value ->> 'id' as id from first_page cross join lateral jsonb_array_elements(first_page.page -> 'items') as item(value)
      union all
      select item.value ->> 'id' as id from second_page cross join lateral jsonb_array_elements(second_page.page -> 'items') as item(value)
    )
    select count(*) = count(distinct id) from all_ids
  ),
  'adjacent keyset pages contain no duplicate post IDs'
);
select throws_ok($$select public.get_campus_feed(null, 51)$$, '22023', null, 'feed page size over 50 is rejected');
select throws_ok($$select public.get_campus_feed('not-a-cursor', 20)$$, '22023', null, 'malformed feed cursor is rejected');

select is(public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'helpful', '00000000-0000-4000-8000-000000000936') ->> 'idempotent', 'false', 'first reaction creates or sets one row');
select is(public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'helpful', '00000000-0000-4000-8000-000000000936') ->> 'idempotent', 'true', 'reaction retry returns the prior result');
select is((select count(*)::int from public.community_post_reactions where actor_user_id = auth.uid() and post_id = '00000000-0000-4000-8000-000000000902'), 1, 'reaction retry creates no duplicate row');
select lives_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'support', '00000000-0000-4000-8000-000000000937')$$, 'a new reaction key can replace the viewer reaction');
select is((select count(*)::int from public.community_post_reactions where actor_user_id = auth.uid() and post_id = '00000000-0000-4000-8000-000000000902'), 1, 'different reaction key still maintains one reaction per post and user');
select throws_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'love', '00000000-0000-4000-8000-000000000938')$$, '22023', null, 'unsupported reaction types are rejected');
select throws_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000903', 'support', '00000000-0000-4000-8000-000000000939')$$, '42501', null, 'reaction on rejected content is denied');
select throws_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000904', 'support', '00000000-0000-4000-8000-000000000940')$$, '42501', null, 'reaction on removed content is denied');
select is(public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-000000000941') ->> 'idempotent', 'false', 'first poll vote creates one row');
select is(public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-000000000941') ->> 'idempotent', 'true', 'vote retry returns the prior result');
select is((select count(*)::int from public.community_poll_votes where voter_user_id = auth.uid() and post_id = '00000000-0000-4000-8000-000000000905'), 1, 'vote retry creates no duplicate row');
select throws_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000942')$$, '23505', null, 'a voter cannot cast a second vote in the same poll');
select throws_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000913', '00000000-0000-4000-8000-000000000943')$$, '42501', null, 'an option from another poll cannot be used');
select throws_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000908', '00000000-0000-4000-8000-000000000913', '00000000-0000-4000-8000-000000000944')$$, '42501', null, 'vote on pending poll is denied');
select throws_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-000000000936')$$, '23505', null, 'idempotency key cannot be reused across write operations');
select is((select count(*)::int from public.community_post_reactions where actor_user_id = '00000000-0000-4000-8000-000000000091'), 0, 'peer cannot read another user reaction');
select is((select count(*)::int from public.community_poll_votes where voter_user_id = '00000000-0000-4000-8000-000000000091'), 0, 'peer cannot read another user vote');

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000093';
select is(jsonb_array_length(public.get_campus_feed(null, 50) -> 'items'), 1, 'cross-campus viewer receives only their own campus feed');
select is(public.get_campus_feed(null, 50) -> 'items' -> 0 ->> 'id', '00000000-0000-4000-8000-000000000906', 'cross-campus feed contains only the Lugazi fixture');
select is((select count(*)::int from public.community_posts where id = '00000000-0000-4000-8000-000000000902'), 0, 'cross-campus viewer cannot read another campus base row');
select is(
  public.create_community_post('Lugazi campus draft.', '00000000-0000-4000-8000-000000000950') ->> 'moderationState',
  'pending',
  'cross-campus author creates only a private pending draft'
);
select is(
  (select campus_slug from public.community_posts where body = 'Lugazi campus draft.'),
  'lugazi',
  'new post campus is derived from the author profile, not client input'
);
select throws_ok($$select public.react_to_community_post('00000000-0000-4000-8000-000000000902', 'support', '00000000-0000-4000-8000-000000000945')$$, '42501', null, 'cross-campus viewer cannot react to another campus post');
select throws_ok($$select public.vote_in_community_poll('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000946')$$, '42501', null, 'cross-campus viewer cannot vote in another campus poll');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000092';
select throws_ok($$select public.moderate_community_post('00000000-0000-4000-8000-000000000901', 'approved')$$, '42501', null, 'authenticated user cannot call the moderation RPC');

reset role;
set local role service_role;
set local request.jwt.claim.role = 'service_role';
set local request.jwt.claim.sub = '';
select throws_ok($$select * from public.community_posts$$, '42501', null, 'service role has no direct UGC table grant');
select lives_ok($$select public.moderate_community_post('00000000-0000-4000-8000-000000000901', 'approved')$$, 'trusted server moderation may approve a pending fixture');
reset role;
select ok(
  exists (
    select 1 from public.community_posts
     where id = '00000000-0000-4000-8000-000000000901'
       and moderation_state = 'approved'
       and moderated_at is not null
       and updated_at >= moderated_at
  ),
  'moderation transition records server timestamps'
);
set local role service_role;
select lives_ok($$select public.moderate_community_post('00000000-0000-4000-8000-000000000901', 'removed')$$, 'trusted server moderation may remove approved content');
select throws_ok($$select public.moderate_community_post('00000000-0000-4000-8000-000000000901', 'approved')$$, '22023', null, 'removed content cannot be re-approved');

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000092';
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.get_campus_feed(null, 50) -> 'items') as item(value)
     where item.value ->> 'id' = '00000000-0000-4000-8000-000000000901'
  ),
  'removed content is excluded again immediately after moderation'
);

reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000094';
select throws_ok($$select public.get_campus_feed(null, 20)$$, '42501', null, 'incomplete account cannot fetch the UGC feed');
select throws_ok($$select public.create_community_post('Before consent', '00000000-0000-4000-8000-000000000947')$$, '42501', null, 'incomplete account cannot create UGC');

select * from finish();
rollback;
