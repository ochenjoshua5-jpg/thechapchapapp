begin;
create extension if not exists pgtap with schema extensions;
insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data) values
 ('00000000-0000-4000-8000-000000000a01','authenticated','authenticated','notice-a@example.test','','{}','{}'),
 ('00000000-0000-4000-8000-000000000a02','authenticated','authenticated','notice-b@example.test','','{}','{}'),
 ('00000000-0000-4000-8000-000000000a03','authenticated','authenticated','notice-c@example.test','','{}','{}');
select plan(8);
insert into public.community_connection_requests (request_id, requester_user_id, recipient_user_id) values
 ('00000000-0000-4000-8000-000000000b01','00000000-0000-4000-8000-000000000a01','00000000-0000-4000-8000-000000000a02');
select is((select count(*) from public.community_notifications where kind='mukwano_request'), 1::bigint, 'pending request creates one notice');
update public.community_connection_requests set status='accepted', responded_at=now() where request_id='00000000-0000-4000-8000-000000000b01';
select is((select count(*) from public.community_notifications where kind='mukwano_accepted'), 1::bigint, 'acceptance creates one notice');
update public.community_notifications set id='00000000-0000-4000-8000-000000000c01' where kind='mukwano_accepted';
insert into public.user_blocks (blocker_user_id, blocked_user_id) values ('00000000-0000-4000-8000-000000000a03','00000000-0000-4000-8000-000000000a01');
insert into public.community_connection_requests (requester_user_id, recipient_user_id) values ('00000000-0000-4000-8000-000000000a01','00000000-0000-4000-8000-000000000a03');
select is((select count(*) from public.community_notifications), 2::bigint, 'blocked pair generates no notice');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000a02',true);
select is((select count(*) from public.community_notifications), 1::bigint, 'owner can only select own notice');
select is((select count(*) from public.list_my_notifications()), 1::bigint, 'list returns only own notice');
select throws_ok($$select public.mark_notification_read('00000000-0000-4000-8000-000000000c01')$$, '42501', 'Notification not available.', 'cannot mark unavailable notice');
select lives_ok($$select public.mark_all_notifications_read()$$, 'owner can mark all read');
select is((select count(*) from public.list_my_notifications() where is_read), 1::bigint, 'own notice marked read');
select * from finish();
rollback;
