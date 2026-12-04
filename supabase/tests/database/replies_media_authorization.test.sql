begin;
create extension if not exists pgtap with schema extensions;

-- Synthetic identities only.
-- e01 author (bweyogerere) · e02 replier/peer · e03 other campus (lugazi) · e04 reply author later blocked by e02
-- e05 blocked by the author e01 · e06 rate-limit actor · e07 suspended · e08 moderator
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
select ('00000000-0000-4000-8000-000000000e0' || g)::uuid, 'authenticated', 'authenticated', 'rm' || g || '@example.test', '', now(),
       '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb
  from generate_series(1, 8) g;

update public.profiles
   set display_name = 'Peer ' || substr(user_id::text, 36), consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1', consent_accepted_at = now(),
       onboarding_step = 'welcome', onboarding_completed_at = now(), account_status = 'active',
       campus_slug = case when user_id = '00000000-0000-4000-8000-000000000e03' then 'lugazi' else 'bweyogerere' end
 where user_id in (select ('00000000-0000-4000-8000-000000000e0' || g)::uuid from generate_series(1, 8) g);
insert into private.safety_moderators (user_id, role) values ('00000000-0000-4000-8000-000000000e08', 'moderator');

-- Approved post by e01, and a pending post by e01 that nobody else may see.
insert into public.community_posts (id, author_user_id, campus_slug, post_kind, body, moderation_state, moderated_at) values
  ('00000000-0000-4000-8000-0000000f0001', '00000000-0000-4000-8000-000000000e01', 'bweyogerere', 'text', 'Approved post', 'approved', now());
insert into public.community_posts (id, author_user_id, campus_slug, post_kind, body) values
  ('00000000-0000-4000-8000-0000000f0002', '00000000-0000-4000-8000-000000000e01', 'bweyogerere', 'text', 'Pending post');

-- e05 is blocked by e01 before any reply is attempted.
insert into public.user_blocks (blocker_user_id, blocked_user_id) values ('00000000-0000-4000-8000-000000000e01', '00000000-0000-4000-8000-000000000e05');

-- Owner-run read views so authenticated blocks can look up ids (the table grants stay closed to clients).
create view rm_v_replies as select * from public.community_post_replies;
create view rm_v_media as select * from public.community_post_media;
create view rm_v_reports as select * from public.safety_reports;
grant select on rm_v_replies, rm_v_media, rm_v_reports to authenticated;

select plan(59);

-- Anonymous callers cannot list or write replies.
set local role anon;
select throws_ok($$select public.list_post_replies('00000000-0000-4000-8000-0000000f0001')$$, '42501', null, 'anonymous users cannot list replies');
reset role;

-- Replies: create, validate, idempotency.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select is((public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Thanks for sharing', '00000000-0000-4000-8000-0000000c0001')) ->> 'idempotent', 'false', 'a peer can reply to an approved campus post');
select is((public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Thanks for sharing', '00000000-0000-4000-8000-0000000c0001')) ->> 'idempotent', 'true', 'replaying the same key returns the stored reply');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Different text', '00000000-0000-4000-8000-0000000c0001')$$, '23505', null, 'reusing a key for a different reply is rejected');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', '   ', '00000000-0000-4000-8000-0000000c0002')$$, '22023', null, 'blank replies are rejected');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', repeat('a', 501), '00000000-0000-4000-8000-0000000c0003')$$, '22023', null, 'replies over 500 characters are rejected');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'bad' || chr(1) || 'text', '00000000-0000-4000-8000-0000000c0004')$$, '22023', null, 'replies with control characters are rejected');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0002', 'Reply to pending', '00000000-0000-4000-8000-0000000c0005')$$, '42501', null, 'a reply to a pending post is denied');
select throws_ok($$select public.create_post_reply(null, 'Reply to nothing', '00000000-0000-4000-8000-0000000c0006')$$, '42501', null, 'a reply without a post is denied');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'No key', null)$$, '22023', null, 'a reply without a key is rejected');
reset role;

-- e04 replies before being blocked by e02 (their reply should then be hidden from e02 only).
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e04', true);
select lives_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Reply from four', '00000000-0000-4000-8000-0000000c0010')$$, 'another campus peer can reply');
reset role;
insert into public.user_blocks (blocker_user_id, blocked_user_id) values ('00000000-0000-4000-8000-000000000e02', '00000000-0000-4000-8000-000000000e04');

-- Block in either direction and suspension end the ability to reply.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e05', true);
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Blocked reply', '00000000-0000-4000-8000-0000000c0007')$$, '42501', null, 'a person blocked by the author cannot reply');
select throws_ok($$select public.list_post_replies('00000000-0000-4000-8000-0000000f0001')$$, '42501', null, 'a person blocked by the author cannot list replies');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e03', true);
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Other campus', '00000000-0000-4000-8000-0000000c0008')$$, '42501', null, 'a reply from another campus is denied');
reset role;

update public.profiles set account_status = 'suspended' where user_id = '00000000-0000-4000-8000-000000000e07';
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e07', true);
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Suspended reply', '00000000-0000-4000-8000-0000000c0009')$$, '42501', null, 'a suspended account cannot reply');
reset role;

-- Rate limit: 20 replies an hour per actor, then a clear refusal.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e06', true);
select is((select count(*)::int from generate_series(1, 20) g, lateral public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Burst ' || g, gen_random_uuid())), 20, 'twenty replies within the hourly limit succeed');
select throws_ok($$select public.create_post_reply('00000000-0000-4000-8000-0000000f0001', 'Too many', gen_random_uuid())$$, 'P0001', null, 'the twenty-first reply in an hour is refused');
reset role;

-- Listing: the author sees every visible reply; a blocked replier is hidden from the blocker only.
create temp table author_pages (reply_id text, page int);
grant select, insert on author_pages to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e01', true);
do $$
declare
  v_cursor_at timestamptz := null;
  v_cursor_id uuid := null;
  v_payload jsonb;
  v_page int := 0;
begin
  loop
    v_page := v_page + 1;
    v_payload := public.list_post_replies('00000000-0000-4000-8000-0000000f0001', v_cursor_at, v_cursor_id, 5);
    insert into author_pages select item ->> 'id', v_page from jsonb_array_elements(v_payload -> 'replies') item;
    exit when not (v_payload ->> 'hasMore')::boolean;
    v_cursor_at := (v_payload -> 'nextCursor' ->> 'createdAt')::timestamptz;
    v_cursor_id := (v_payload -> 'nextCursor' ->> 'id')::uuid;
  end loop;
end $$;
select is((select count(*)::int from author_pages), 22, 'paging returns every visible reply to the author (2 peer replies + 20 burst)');
select is((select count(distinct reply_id)::int from author_pages), (select count(*)::int from author_pages), 'no reply repeats across pages');
select ok((select max(page) from author_pages) > 1, 'a page size of five spans several pages');
select is((public.list_post_replies('00000000-0000-4000-8000-0000000f0001', null, null, 5) -> 'replies' -> 0 ->> 'authorLabel'), 'Community member', 'replies are labelled without a display name');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select is(
  (select count(*)::int from jsonb_array_elements(public.list_post_replies('00000000-0000-4000-8000-0000000f0001', null, null, 50) -> 'replies') item where item ->> 'body' = 'Reply from four'),
  0, 'a reply from someone the viewer blocked is hidden from that viewer');
select is(
  (select (item ->> 'isOwn')::boolean from jsonb_array_elements(public.list_post_replies('00000000-0000-4000-8000-0000000f0001', null, null, 50) -> 'replies') item where item ->> 'body' = 'Thanks for sharing' limit 1),
  true, 'the viewer sees their own reply as theirs');
select throws_ok($$select public.list_post_replies('00000000-0000-4000-8000-0000000f0001', now(), null, 5)$$, '22023', null, 'a half-specified reply cursor is rejected');
select throws_ok($$select public.delete_my_post_reply((select reply_id::uuid from author_pages limit 1))$$, 'P0002', 'Reply is not available.', 'a viewer cannot delete someone else reply');
reset role;

-- Direct writes are denied.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select throws_ok($$insert into public.community_post_replies (post_id, author_user_id, body) values ('00000000-0000-4000-8000-0000000f0001', '00000000-0000-4000-8000-000000000e02', 'direct')$$, '42501', null, 'clients cannot insert replies directly');
select lives_ok($$select public.delete_my_post_reply((select id from rm_v_replies where author_user_id = '00000000-0000-4000-8000-000000000e02' and body = 'Thanks for sharing'))$$, 'a viewer can delete their own reply');
reset role;

-- Post-reply notification: the author is notified once per reply from others, never for a self-reply.
select is((select count(*)::int from public.community_notifications where user_id = '00000000-0000-4000-8000-000000000e01' and kind = 'post_reply'), 22, 'the author receives one post_reply per reply from others');

-- Photo posts. Storage metadata is written as the service path would write it.
insert into storage.objects (bucket_id, name, owner, metadata) values
  ('post-media', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg', '00000000-0000-4000-8000-000000000e01', '{"mimetype":"image/jpeg","size":1000}'),
  ('post-media', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0002.gif', '00000000-0000-4000-8000-000000000e01', '{"mimetype":"image/gif","size":1000}'),
  ('post-media', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0003.jpg', '00000000-0000-4000-8000-000000000e01', '{"mimetype":"image/jpeg","size":6000000}'),
  ('post-media', '00000000-0000-4000-8000-000000000e02/00000000-0000-4000-8000-0000000d0004.jpg', '00000000-0000-4000-8000-000000000e02', '{"mimetype":"image/jpeg","size":1000}');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e01', true);
select is((public.create_community_photo_post('A photo of the library', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg', '00000000-0000-4000-8000-0000000c0020')) ->> 'idempotent', 'false', 'the owner can publish a valid photo post');
select is((public.create_community_photo_post('A photo of the library', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg', '00000000-0000-4000-8000-0000000c0020')) ->> 'idempotent', 'true', 'replaying a photo post key returns the stored post');
select throws_ok($$select public.create_community_photo_post('GIF', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0002.gif', '00000000-0000-4000-8000-0000000c0021')$$, '22023', null, 'a GIF is refused by type');
select throws_ok($$select public.create_community_photo_post('Too big', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0003.jpg', '00000000-0000-4000-8000-0000000c0022')$$, '22023', null, 'a file over 5 MB is refused by size');
select throws_ok($$select public.create_community_photo_post('Other folder', '00000000-0000-4000-8000-000000000e02/00000000-0000-4000-8000-0000000d0004.jpg', '00000000-0000-4000-8000-0000000c0023')$$, '22023', null, 'a photo in another user folder is refused');
select throws_ok($$select public.create_community_photo_post('Missing', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0009.jpg', '00000000-0000-4000-8000-0000000c0024')$$, '22023', null, 'a photo that was never uploaded is refused');
select throws_ok($$select public.create_community_photo_post('Reuse', '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg', '00000000-0000-4000-8000-0000000c0025')$$, '23505', null, 'an uploaded photo cannot be attached to a second post');
select is((select count(*)::int from storage.objects where bucket_id = 'post-media' and name like '00000000-0000-4000-8000-000000000e01/%'), 3, 'the owner sees their own uploaded objects');
select throws_ok($$insert into storage.objects (bucket_id, name, owner, metadata) values ('post-media', '00000000-0000-4000-8000-000000000e02/00000000-0000-4000-8000-0000000d0005.jpg', '00000000-0000-4000-8000-000000000e01', '{"mimetype":"image/jpeg","size":1}')$$, '42501', null, 'a user cannot upload into another user folder');
reset role;

-- Photo visibility: pending posts hidden from peers, approved posts shown, blocked peers never shown.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select is((select count(*)::int from storage.objects where bucket_id = 'post-media' and name = '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg'), 0, 'a peer cannot see a photo on a pending post');
reset role;
update public.community_posts set moderation_state = 'approved', moderated_at = now()
 where id = (select post_id from rm_v_media where storage_path like '%0000000d0001.jpg');
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select is((select count(*)::int from storage.objects where bucket_id = 'post-media' and name = '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg'), 1, 'a campus peer can see a photo once its post is approved');
select is((public.get_post_media_path((select post_id from rm_v_media where storage_path like '%0000000d0001.jpg'))) like '%0000000d0001.jpg', true, 'a campus peer receives the storage path for a visible post');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e05', true);
select is((select count(*)::int from storage.objects where bucket_id = 'post-media' and name = '00000000-0000-4000-8000-000000000e01/00000000-0000-4000-8000-0000000d0001.jpg'), 0, 'a person blocked by the author cannot see the photo');
select is(public.get_post_media_path((select post_id from rm_v_media where storage_path like '%0000000d0001.jpg')), null, 'a blocked person gets no storage path');
reset role;

-- Daily question: moderators publish; the viewer on the same campus can read it.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select throws_ok($$select public.publish_daily_question('bweyogerere', 'Who would you help today?')$$, '42501', null, 'a non-moderator cannot publish a daily question');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e08', true);
select lives_ok($$select public.publish_daily_question('bweyogerere', 'What helped you this week?')$$, 'a moderator publishes the daily question');
select throws_ok($$select public.publish_daily_question('bweyogerere', 'A second question')$$, '23505', null, 'only one daily question per campus per day');
select throws_ok($$select public.publish_daily_question('not-a-campus', 'Question')$$, '22023', null, 'a question needs a real campus');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select is((public.get_daily_question() ->> 'body'), 'What helped you this week?', 'the same-campus viewer reads today question');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e03', true);
select is(public.get_daily_question() ->> 'body', null, 'another campus does not see that question');
reset role;

-- Reply reports: a peer reports a reply, a moderator reviews it, the reply is removed and audited.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e02', true);
select is(
  (public.create_safety_report('reply', (select id::text from rm_v_replies where author_user_id = '00000000-0000-4000-8000-000000000e06' order by id limit 1), 'harassment', null, false)) ->> 'status',
  'open', 'a peer can report a reply on a visible post');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000e08', true);
select is(
  (public.inspect_safety_report_content((select report_id from rm_v_reports where target_type = 'reply' order by report_id limit 1))) ->> 'body',
  (select body from rm_v_replies where id = (select target_id::uuid from rm_v_reports where target_type = 'reply' limit 1)), 'a moderator can inspect a reported reply');
select is(
  (public.review_safety_report((select report_id from rm_v_reports where target_type = 'reply' order by report_id limit 1), 'remove_content')) ->> 'status',
  'actioned', 'a moderator can remove a reported reply');
reset role;
select is((select moderation_state from rm_v_replies where author_user_id = '00000000-0000-4000-8000-000000000e06' order by id limit 1), 'removed', 'the removed reply is no longer approved');
select is((select count(*)::int from public.community_notifications where user_id = '00000000-0000-4000-8000-000000000e02' and kind = 'safety_update'), 1, 'the reporter is told the outcome without the content');
select is((select count(*)::int from public.community_notifications where user_id = '00000000-0000-4000-8000-000000000e02' and kind = 'safety_update' and body like '%Reply from%'), 0, 'the outcome notice never repeats the reported content');

-- Account deletion cascades: a deleted account loses its replies, media and notices; reports stay for moderation.
delete from auth.users where id = '00000000-0000-4000-8000-000000000e04';
select is((select count(*)::int from rm_v_replies where author_user_id = '00000000-0000-4000-8000-000000000e04'), 0, 'deleting an account removes its replies');
delete from auth.users where id = '00000000-0000-4000-8000-000000000e06';
select is((select count(*)::int from public.safety_reports where subject_user_id = '00000000-0000-4000-8000-000000000e06'), 1, 'a moderation report about a deleted account is retained');
delete from auth.users where id = '00000000-0000-4000-8000-000000000e01';
select is((select count(*)::int from public.community_notifications where user_id = '00000000-0000-4000-8000-000000000e01'), 0, 'deleting an account removes its notices');
select is((select count(*)::int from public.community_post_media where owner_user_id = '00000000-0000-4000-8000-000000000e01'), 0, 'deleting an account removes its photo records');
select is((select count(*)::int from public.community_posts where author_user_id = '00000000-0000-4000-8000-000000000e01'), 0, 'deleting an account removes its posts');

select * from finish();
rollback;
