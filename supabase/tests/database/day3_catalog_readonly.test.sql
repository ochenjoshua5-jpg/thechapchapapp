begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

set local role anon;
select is((select count(*)::int from public.campuses), 3, 'anonymous clients can read the campus catalogue');
select is((select label from public.campuses where slug = 'bweyogerere'), 'Bweyogerere', 'Bweyogerere is present');
select is((select count(*)::int from public.interests), 8, 'anonymous clients can read the interest catalogue');
select is((select count(*)::int from public.community_groups), 6, 'anonymous clients can read the group catalogue');
select is((select count(*)::int from public.community_members), 6, 'anonymous clients can read the community directory');
select is((select display_name from public.community_members where id = 'member-ari'), 'Ari', 'community names use neutral display names');
select throws_ok(
  $$insert into public.campuses (slug, label) values ('test', 'Not allowed')$$,
  '42501',
  null,
  'anonymous clients cannot add catalogue rows'
);
select throws_ok(
  $$update public.community_members set display_name = 'Changed' where id = 'member-ari'$$,
  '42501',
  null,
  'anonymous clients cannot modify community members'
);

reset role;
set local role authenticated;
select is((select count(*)::int from public.campuses), 3, 'authenticated clients can read the same catalogue');
select is((select count(*)::int from public.community_members), 6, 'authenticated clients can read community members');
select throws_ok(
  $$insert into public.community_members (id, display_name, campus_slug) values ('member-test', 'Test Member', 'bweyogerere')$$,
  '42501',
  null,
  'authenticated clients cannot add community members'
);
select throws_ok(
  $$update public.community_members set display_name = 'Changed' where id = 'member-kito'$$,
  '42501',
  null,
  'authenticated clients cannot modify community members'
);

select * from finish();
rollback;
