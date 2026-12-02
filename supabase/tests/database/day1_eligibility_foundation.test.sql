-- Synthetic-only regression for the inert eligibility foundation.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

select has_table('private', 'school_eligibility_drafts', 'private draft table exists');
select ok(not has_table_privilege('anon', 'private.school_eligibility_drafts', 'SELECT'), 'anonymous has no read grant');
select ok(not has_table_privilege('authenticated', 'private.school_eligibility_drafts', 'SELECT,INSERT,UPDATE,DELETE'), 'authenticated has no table grants');
select ok(not has_table_privilege('service_role', 'private.school_eligibility_drafts', 'SELECT,INSERT,UPDATE,DELETE'), 'service role has no table grants');
select ok((select relrowsecurity from pg_catalog.pg_class where oid = 'private.school_eligibility_drafts'::regclass), 'RLS enabled');
select ok((select relforcerowsecurity from pg_catalog.pg_class where oid = 'private.school_eligibility_drafts'::regclass), 'RLS forced');

insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data)
values
 ('00000000-0000-4000-8000-000000000191', 'authenticated', 'authenticated', 'eligibility-a@example.test', '', '{}'::jsonb, '{}'::jsonb),
 ('00000000-0000-4000-8000-000000000192', 'authenticated', 'authenticated', 'eligibility-b@example.test', '', '{}'::jsonb, '{}'::jsonb);
insert into private.school_eligibility_drafts (user_id, requested_campus_slug, age_band)
values ('00000000-0000-4000-8000-000000000191', 'bweyogerere', '13_17');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000191';
select throws_ok($$select * from private.school_eligibility_drafts where user_id = '00000000-0000-4000-8000-000000000191'$$, '42501', null, 'client cannot read own draft');
select throws_ok($$update private.school_eligibility_drafts set age_band = '18_19' where user_id = '00000000-0000-4000-8000-000000000192'$$, '42501', null, 'client cannot change another user draft');
reset role;
set local role anon;
select throws_ok($$insert into private.school_eligibility_drafts (user_id, requested_campus_slug) values ('00000000-0000-4000-8000-000000000192', 'lugazi')$$, '42501', null, 'anonymous cannot issue draft');
reset role;
select throws_ok($$update private.school_eligibility_drafts set assessment_status = 'approved' where user_id = '00000000-0000-4000-8000-000000000191'$$, '23514', null, 'privileged SQL cannot approve through scaffold');
select throws_ok($$update private.school_eligibility_drafts set guardian_permission_status = 'confirmed' where user_id = '00000000-0000-4000-8000-000000000191'$$, '23514', null, 'privileged SQL cannot record permission through scaffold');
select throws_ok($$update private.school_eligibility_drafts set age_band = 'under_13' where user_id = '00000000-0000-4000-8000-000000000191'$$, '23514', null, 'out-of-scope age band rejected');

select * from finish();
rollback;
