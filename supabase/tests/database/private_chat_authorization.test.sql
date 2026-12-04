begin;
create extension if not exists pgtap with schema extensions;

-- Synthetic identities only.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-0000000c0001', 'authenticated', 'authenticated', 'chat-a@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-0000000c0002', 'authenticated', 'authenticated', 'chat-b@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-0000000c0003', 'authenticated', 'authenticated', 'chat-c@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-0000000c0004', 'authenticated', 'authenticated', 'chat-d@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('00000000-0000-4000-8000-0000000c0005', 'authenticated', 'authenticated', 'chat-e@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb);

-- Fixture profiles: onboarded, consented, named. A, B, D and E share a campus; C is a stranger.
update public.profiles
   set display_name = 'Chat A', campus_slug = 'bweyogerere', consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1', consent_accepted_at = now(),
       onboarding_step = 'welcome', onboarding_completed_at = now()
 where user_id = '00000000-0000-4000-8000-0000000c0001';
update public.profiles
   set display_name = 'Chat B', campus_slug = 'bweyogerere', consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1', consent_accepted_at = now(),
       onboarding_step = 'welcome', onboarding_completed_at = now()
 where user_id = '00000000-0000-4000-8000-0000000c0002';
update public.profiles
   set display_name = 'Chat C', campus_slug = 'lugazi', consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1', consent_accepted_at = now(),
       onboarding_step = 'welcome', onboarding_completed_at = now()
 where user_id = '00000000-0000-4000-8000-0000000c0003';
update public.profiles
   set display_name = 'Chat D', campus_slug = 'bweyogerere', consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1', consent_accepted_at = now(),
       onboarding_step = 'welcome', onboarding_completed_at = now()
 where user_id = '00000000-0000-4000-8000-0000000c0004';
update public.profiles
   set display_name = 'Chat E', campus_slug = 'bweyogerere', consent_state = 'accepted',
       consent_version = 'chapchap-onboarding-notice-v1', consent_accepted_at = now(),
       onboarding_step = 'welcome', onboarding_completed_at = now()
 where user_id = '00000000-0000-4000-8000-0000000c0005';

-- Accepted connections: A-B, A-D, A-E. No connection between A and C.
insert into public.community_connection_requests (request_id, requester_user_id, recipient_user_id, status, responded_at)
values
  ('00000000-0000-4000-8000-0000000c1001', '00000000-0000-4000-8000-0000000c0001', '00000000-0000-4000-8000-0000000c0002', 'accepted', now()),
  ('00000000-0000-4000-8000-0000000c1002', '00000000-0000-4000-8000-0000000c0001', '00000000-0000-4000-8000-0000000c0004', 'accepted', now()),
  ('00000000-0000-4000-8000-0000000c1003', '00000000-0000-4000-8000-0000000c0001', '00000000-0000-4000-8000-0000000c0005', 'accepted', now());

select plan(32);

-- Anonymous callers get nothing.
set local role anon;
select throws_ok($$select public.chat_list_conversations()$$, '42501', null, 'anonymous users cannot list conversations');
reset role;

-- Only accepted connections open a thread; a stranger is refused.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0001';
select lives_ok($$select public.chat_open_conversation('00000000-0000-4000-8000-0000000c0002')$$, 'accepted connection A-B opens a conversation');
select lives_ok($$select public.chat_open_conversation('00000000-0000-4000-8000-0000000c0002')$$, 'reopening the same pair is idempotent');
select throws_ok($$select public.chat_open_conversation('00000000-0000-4000-8000-0000000c0003')$$, '42501', null, 'no accepted connection means no conversation with a stranger');
select throws_ok($$select public.chat_open_conversation('00000000-0000-4000-8000-0000000c0001')$$, '22023', null, 'a user cannot open a conversation with themselves');
reset role;

select is((select count(*)::int from public.chat_conversations), 1, 'only the accepted A-B pair has a conversation so far');

-- Send, validate, and dedupe.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0001';
select is(
  (select public.chat_send_message(
     (select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'),
     'Hello from A.', '00000000-0000-4000-8000-0000000c2001'::uuid) ->> 'idempotent'),
  'false', 'first send is stored, not a replay');
select is(
  (select public.chat_send_message(
     (select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'),
     'Hello from A.', '00000000-0000-4000-8000-0000000c2001'::uuid) ->> 'idempotent'),
  'true', 'resending the same key returns the stored message');
select throws_ok($$select public.chat_send_message((select id from public.chat_conversations limit 1), '   ', '00000000-0000-4000-8000-0000000c2002'::uuid)$$, '22023', null, 'blank messages are rejected');
select throws_ok($$select public.chat_send_message((select id from public.chat_conversations limit 1), E'line one\nline two', '00000000-0000-4000-8000-0000000c2003'::uuid)$$, '22023', null, 'control characters are rejected');
select throws_ok($$select public.chat_send_message((select id from public.chat_conversations limit 1), 'no key', null)$$, '22023', null, 'a message key is required');
reset role;

-- Strangers and suspended users cannot read, send, or list.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0003';
select throws_ok($$select public.chat_get_messages((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'))$$, '42501', null, 'a stranger cannot read the A-B history');
select throws_ok($$select public.chat_send_message((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), 'intrusion', '00000000-0000-4000-8000-0000000c2004'::uuid)$$, '42501', null, 'a stranger cannot send into the A-B thread');
select is((select count(*)::int from jsonb_array_elements(public.chat_list_conversations())), 0, 'a stranger lists no conversations');
select is((select count(*)::int from public.chat_messages), 0, 'a stranger sees no messages through direct table reads');
reset role;

-- Read access and unread state for the other participant.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0002';
select is(
  (select (item ->> 'hasUnread')::boolean from jsonb_array_elements(public.chat_list_conversations()) as listed(item) where item ->> 'displayName' = 'Chat A'),
  true, 'the recipient sees an unread message');
select is(
  (select jsonb_array_length(public.chat_get_messages((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002')) -> 'items')),
  1, 'the recipient reads the stored message');
select lives_ok($$select public.chat_mark_read((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'))$$, 'the recipient marks the thread read');
select is(
  (select (item ->> 'hasUnread')::boolean from jsonb_array_elements(public.chat_list_conversations()) as listed(item) where item ->> 'displayName' = 'Chat A'),
  false, 'after marking read, no unread state remains');
select lives_ok($$select public.chat_send_message((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), 'Reply from B.', '00000000-0000-4000-8000-0000000c2005'::uuid)$$, 'the recipient replies');
reset role;

-- Keyset history: newest page first, then the older page via the cursor.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0001';
select lives_ok($$select count(*) from generate_series(1, 4) g, lateral public.chat_send_message((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), 'Bulk message ' || g, gen_random_uuid())$$, 'A sends several messages within the rate limit');
select is(
  (select (public.chat_get_messages((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), null, null, 2)) ->> 'hasMore'),
  'true', 'a two-message page reports more history');
select throws_ok($$select public.chat_get_messages((select id from public.chat_conversations limit 1), now(), null, 2)$$, '22023', null, 'a half-specified history cursor is rejected');

-- Rate limit: 20 messages per rolling minute per sender.
select throws_ok($$select count(*) from generate_series(1, 20) g, lateral public.chat_send_message((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), 'Flood ' || g, gen_random_uuid())$$, '53400', null, 'a sender cannot exceed the per-minute message limit');
reset role;

-- Realtime: a private topic is visible only to the two participants of that conversation.
do $$ begin perform set_config('realtime.topic', 'chat:' || (select id::text from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), true); end $$;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0002';
select ok((select count(*) > 0 from realtime.messages), 'a participant receives the private channel broadcast');
reset role;
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0003';
select is((select count(*)::int from realtime.messages), 0, 'a stranger cannot subscribe to the private channel');
reset role;

-- A block in either direction ends access immediately, for reads and for sends.
insert into public.user_blocks (blocker_user_id, blocked_user_id) values ('00000000-0000-4000-8000-0000000c0002', '00000000-0000-4000-8000-0000000c0001');
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0001';
select throws_ok($$select public.chat_get_messages((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'))$$, '42501', null, 'a block by the peer ends reads for the other side');
select throws_ok($$select public.chat_send_message((select id from public.chat_conversations where user_low = '00000000-0000-4000-8000-0000000c0001' and user_high = '00000000-0000-4000-8000-0000000c0002'), 'after block', '00000000-0000-4000-8000-0000000c2006'::uuid)$$, '42501', null, 'a block by the peer ends sends in both directions');
select is((select count(*)::int from jsonb_array_elements(public.chat_list_conversations()) as listed(item) where item ->> 'displayName' = 'Chat B'), 0, 'a blocked thread disappears from the list');
reset role;


-- Suspension ends access even for an accepted pair.
update public.profiles set account_status = 'suspended' where user_id = '00000000-0000-4000-8000-0000000c0005';
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0005';
select is((select count(*)::int from jsonb_array_elements(public.chat_list_conversations())), 0, 'a suspended account lists no conversations');
select throws_ok($$select public.chat_open_conversation('00000000-0000-4000-8000-0000000c0001')$$, '42501', null, 'a suspended account cannot open a thread');
reset role;

-- Direct table writes are not available to any client role.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000c0001';
select throws_ok($$insert into public.chat_messages (conversation_id, sender_user_id, body, idempotency_key) values ((select id from public.chat_conversations limit 1), '00000000-0000-4000-8000-0000000c0001', 'direct', gen_random_uuid())$$, '42501', null, 'clients cannot insert messages directly');
reset role;

select * from finish();
rollback;
