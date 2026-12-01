begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic local-only auth subjects. Never use real student records here.
insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data
)
values
  (
    '00000000-0000-4000-8000-000000000011',
    'authenticated',
    'authenticated',
    'profile-owner@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000012',
    'authenticated',
    'authenticated',
    'profile-other@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  )
on conflict (id) do nothing;

select plan(5);

set local role anon;
select throws_ok(
  $$ select user_id from public.profiles $$,
  '42501',
  null,
  'anonymous role cannot read profile rows'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000011';
select is(
  (select count(*) from public.profiles),
  1::bigint,
  'authenticated owner sees one profile row'
);
select is(
  (select user_id::text from public.profiles),
  '00000000-0000-4000-8000-000000000011',
  'authenticated owner sees only their own profile'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000012';
select is(
  (select count(*) from public.profiles where user_id = '00000000-0000-4000-8000-000000000011'),
  0::bigint,
  'another authenticated user cannot read the owner profile'
);
select is(
  (select count(*) from public.profiles),
  1::bigint,
  'another authenticated user sees only their own profile'
);

reset role;
select * from finish();
rollback;
