begin;
create extension if not exists pgtap with schema extensions;
insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data) values
 ('00000000-0000-4000-8000-000000000d01','authenticated','authenticated','mod-a@example.test','','{}','{}'),
 ('00000000-0000-4000-8000-000000000d02','authenticated','authenticated','mod-b@example.test','','{}','{}');
update public.profiles set account_status = 'active' where user_id in ('00000000-0000-4000-8000-000000000d01','00000000-0000-4000-8000-000000000d02');
insert into private.safety_moderators (user_id, role) values ('00000000-0000-4000-8000-000000000d01','moderator');
insert into public.community_posts(id, author_user_id, campus_slug, post_kind, body) values
 ('00000000-0000-4000-8000-000000000e01','00000000-0000-4000-8000-000000000d02','bweyogerere','text','Reported post');
insert into public.safety_reports(report_id, reporter_user_id, target_type, target_id, subject_user_id, category)
values ('00000000-0000-4000-8000-000000000f01','00000000-0000-4000-8000-000000000d01','post','00000000-0000-4000-8000-000000000e01','00000000-0000-4000-8000-000000000d02','spam');
select plan(8);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000d02',true);
select is(public.am_i_safety_moderator(), false, 'non-moderator denied role');
select throws_ok($$select public.inspect_safety_report_content('00000000-0000-4000-8000-000000000f01')$$,'42501','Authorized safety moderator required.','non-moderator cannot inspect');
select throws_ok($$select public.get_safety_review_queue()$$,'42501','Authorized safety moderator required.','non-moderator cannot list');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000d01',true);
select is(public.am_i_safety_moderator(), true, 'moderator recognized');
select is(public.inspect_safety_report_content('00000000-0000-4000-8000-000000000f01')->>'body', 'Reported post', 'moderator can inspect reported post');
select lives_ok($$select public.review_safety_report('00000000-0000-4000-8000-000000000f01','suspend_account')$$,'moderator may suspend subject');
reset role;
select is((select count(*) from private.safety_audit_log where report_id='00000000-0000-4000-8000-000000000f01' and action='report_content_viewed'),1::bigint,'inspection is audited');
select throws_ok($$insert into public.community_posts(author_user_id,campus_slug,post_kind,body) values ('00000000-0000-4000-8000-000000000d02','bweyogerere','text','Blocked')$$,'42501','UGC is not available for this account.','suspended author cannot insert a post');
select * from finish();
rollback;
