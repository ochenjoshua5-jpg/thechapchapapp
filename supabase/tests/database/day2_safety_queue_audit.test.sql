-- Synthetic-only queue-read audit and authorization regression.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data)
values
 ('00000000-0000-4000-8000-000000000211', 'authenticated', 'authenticated', 'queue-mod@example.test', '', '{}'::jsonb, '{}'::jsonb),
 ('00000000-0000-4000-8000-000000000212', 'authenticated', 'authenticated', 'queue-user@example.test', '', '{}'::jsonb, '{}'::jsonb);
insert into private.safety_moderators (user_id, role)
values ('00000000-0000-4000-8000-000000000211', 'moderator');
insert into public.safety_reports (report_id, reporter_user_id, target_type, target_id, category, details)
values ('00000000-0000-4000-8000-000000000213', '00000000-0000-4000-8000-000000000212', 'post',
        '00000000-0000-4000-8000-000000000214', 'other', 'SYNTHETIC_PRIVATE_EVIDENCE');

set local role anon;
select throws_ok($$select public.get_safety_review_queue()$$, '42501', null, 'anonymous cannot load queue');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000212';
select throws_ok($$select public.get_safety_review_queue()$$, '42501', null, 'unassigned user cannot load queue');
select throws_ok($$select * from private.safety_audit_log$$, '42501', null, 'regular user cannot read audit');
reset role;
select is((select count(*)::int from private.safety_audit_log where action = 'report_queue_viewed'), 0, 'denied requests do not create successful-read events');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000211';
select throws_ok($$select public.get_safety_review_queue('invalid', 30)$$, '22023', null, 'invalid queue filter rejected');
select is(jsonb_array_length(public.get_safety_review_queue('open', 30) -> 'reports'), 1, 'assigned active moderator receives report');
reset role;
select is((select count(*)::int from private.safety_audit_log where action = 'report_queue_viewed'), 1, 'successful read is audited once');
select is((select actor_user_id from private.safety_audit_log where action = 'report_queue_viewed'), '00000000-0000-4000-8000-000000000211'::uuid, 'audit identifies moderator');
select is((select metadata from private.safety_audit_log where action = 'report_queue_viewed'), '{"status":"open","returnedCount":1}'::jsonb, 'audit metadata contains only filter and count');
select ok((select metadata::text not like '%SYNTHETIC_PRIVATE_EVIDENCE%' and metadata::text not like '%00000000-0000-4000-8000-000000000212%' from private.safety_audit_log where action = 'report_queue_viewed'), 'audit does not copy reporter identity or report evidence');

update public.profiles set account_status = 'suspended' where user_id = '00000000-0000-4000-8000-000000000211';
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000211';
select throws_ok($$select public.get_safety_review_queue()$$, '42501', null, 'suspended moderator cannot load queue');
reset role;
select is((select count(*)::int from private.safety_audit_log where action = 'report_queue_viewed'), 1, 'denied and invalid requests add no successful-read events');

select * from finish();
rollback;
