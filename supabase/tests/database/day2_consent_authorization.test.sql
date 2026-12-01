-- Fail-closed school verification regression on a freshly reset local database.
-- Synthetic identities only. Consent UI is not proof of guardian permission.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select hasnt_table('public', 'verification_challenges',
  'no unreviewed challenge issuance or consumption table exists');

insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data)
values
 ('00000000-0000-4000-8000-000000000081', 'authenticated', 'authenticated', 'day2-a@example.test', '', '{}'::jsonb, '{}'::jsonb),
 ('00000000-0000-4000-8000-000000000082', 'authenticated', 'authenticated', 'day2-b@example.test', '', '{}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null,
  'anonymous clients cannot read private profiles');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000081';
select is((select count(*)::integer from public.profiles where user_id = auth.uid()), 1,
  'authenticated user can read own profile');
select is((select count(*)::integer from public.profiles where user_id = '00000000-0000-4000-8000-000000000082'), 0,
  'authenticated user cannot read another profile');
select throws_ok($$update public.profiles set verification_status = 'verified'
  where user_id = '00000000-0000-4000-8000-000000000081'$$, '42501', null,
  'client cannot set own verification');
reset role;
select throws_ok($$update public.profiles set verification_status = 'verified'
  where user_id = '00000000-0000-4000-8000-000000000081'$$, '23514', null,
  'verification remains pending even through privileged SQL');

select * from finish();
rollback;
