begin;

create extension if not exists pgtap with schema extensions;

-- Synthetic catalog rows are test-local and rolled back, not production seed data.
insert into public.community_groups (id, title, summary, campus_slug, interest_slugs) values
  ('bweyogerere-study-sprint', 'Study Sprint Circle', 'A friendly space for quiet study goals and sharing reading tips.', 'bweyogerere', array['study-skills', 'reading']),
  ('bweyogerere-weekend-football', 'Weekend Football', 'Talk formations, favorite teams, and the next friendly match.', 'bweyogerere', array['football']),
  ('namugongo-creative-corner', 'Creative Corner', 'Share small art ideas, playlists, and creative prompts.', 'namugongo', array['art', 'music']),
  ('namugongo-board-games', 'Board Game Break', 'Swap easy-to-learn game ideas for a relaxed break.', 'namugongo', array['board-games']),
  ('lugazi-green-steps', 'Green Steps Club', 'Collect simple ideas for caring for nearby shared spaces.', 'lugazi', array['environment', 'art']),
  ('lugazi-code-and-create', 'Code & Create', 'Beginner-friendly coding puzzles and project sketches.', 'lugazi', array['coding', 'study-skills'])
on conflict (id) do nothing;

insert into public.community_members (id, display_name, campus_slug, interest_slugs, group_ids) values
  ('member-ari', 'Ari', 'bweyogerere', array['reading', 'coding'], array['bweyogerere-study-sprint']),
  ('member-kito', 'Kito', 'bweyogerere', array['football', 'music'], array['bweyogerere-weekend-football']),
  ('member-lumi', 'Lumi', 'namugongo', array['art', 'music'], array['namugongo-creative-corner']),
  ('member-nia', 'Nia', 'namugongo', array['reading', 'board-games'], array['namugongo-board-games']),
  ('member-ayo', 'Ayo', 'lugazi', array['environment', 'art'], array['lugazi-green-steps']),
  ('member-zuri', 'Zuri', 'lugazi', array['coding', 'study-skills'], array['lugazi-code-and-create'])
on conflict (id) do nothing;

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
