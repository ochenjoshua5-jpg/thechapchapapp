begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

set local role anon;
select is((select count(*)::int from public.campuses), 3, 'anonymous clients can read the three synthetic campus options');
select is((select label from public.campuses where slug = 'bweyogerere'), 'Bweyogerere', 'Bweyogerere is present');
select is((select count(*)::int from public.interests), 8, 'anonymous clients can read sample interests');
select is((select count(*)::int from public.community_groups), 6, 'anonymous clients can read sample groups');
select is((select count(*)::int from public.demo_members), 6, 'anonymous clients can read the fictional sample members');
select is((select count(*)::int from public.demo_members where is_fictional is true), 6, 'every sample member is explicitly marked fictional');
select throws_ok(
  $$insert into public.campuses (slug, label) values ('test', 'Not allowed')$$,
  '42501',
  null,
  'anonymous clients cannot add catalogue rows'
);
select throws_ok(
  $$update public.demo_members set display_name = 'Changed' where id = 'fictional-ari-example'$$,
  '42501',
  null,
  'anonymous clients cannot modify fictional members'
);

reset role;
set local role authenticated;
select is((select count(*)::int from public.campuses), 3, 'authenticated local clients can read the same static catalogue');
select is((select count(*)::int from public.demo_members where is_fictional is true), 6, 'authenticated clients only see the seeded fictional samples');

select * from finish();
rollback;
