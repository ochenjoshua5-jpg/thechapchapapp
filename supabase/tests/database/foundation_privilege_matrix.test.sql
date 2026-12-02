-- Metadata guardrails. Behavioral authorization and concurrency still require the other pgTAP and integration tests.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.profiles'::regclass), 'profiles force RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.community_posts'::regclass), 'posts force RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.community_notifications'::regclass), 'notifications force RLS');
select ok(not has_table_privilege('anon','public.profiles','SELECT'), 'anonymous cannot read profiles');
select ok(not has_table_privilege('authenticated','public.profiles','UPDATE'), 'users cannot update profile table directly');
select ok(not has_table_privilege('authenticated','public.community_posts','INSERT'), 'users cannot insert post table directly');
select ok(not has_table_privilege('authenticated','public.community_notifications','UPDATE'), 'users cannot update notification table directly');
select ok(not has_table_privilege('authenticated','public.safety_reports','SELECT'), 'users cannot directly read safety reports');
select ok(not has_function_privilege('anon','public.list_my_notifications()','EXECUTE'), 'anonymous cannot invoke notice list');
select ok(has_function_privilege('authenticated','public.list_my_notifications()','EXECUTE'), 'authenticated role may call owner-scoped notice list');
select ok(not has_function_privilege('authenticated','public.assign_safety_moderator(uuid,text)','EXECUTE'), 'users cannot grant moderator roles');
select ok(not has_function_privilege('anon','public.get_safety_review_queue(text,integer)','EXECUTE'), 'anonymous cannot call moderator queue');
select * from finish();
rollback;
