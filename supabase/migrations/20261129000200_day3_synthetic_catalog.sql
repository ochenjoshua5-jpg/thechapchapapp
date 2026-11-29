-- Day 3 local-only catalogue. Every member row is a fabricated example, never an auth user.
-- Tables are read-only to app roles and contain no real student, account, or verification data.

begin;

create table public.campuses (
  slug text primary key check (slug in ('bweyogerere', 'namugongo', 'lugazi')),
  label text not null unique
);

create table public.interests (
  slug text primary key check (slug in (
    'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games'
  )),
  label text not null unique
);

create table public.community_groups (
  id text primary key,
  title text not null,
  summary text not null,
  campus_slug text not null references public.campuses(slug),
  interest_slugs text[] not null default '{}'
);

create table public.demo_members (
  id text primary key,
  display_name text not null,
  campus_slug text not null references public.campuses(slug),
  interest_slugs text[] not null default '{}',
  group_ids text[] not null default '{}',
  is_fictional boolean not null default true check (is_fictional is true)
);

insert into public.campuses (slug, label) values
  ('bweyogerere', 'Bweyogerere'),
  ('namugongo', 'Namugongo'),
  ('lugazi', 'Lugazi')
on conflict (slug) do nothing;

insert into public.interests (slug, label) values
  ('reading', 'Reading'),
  ('music', 'Music'),
  ('football', 'Football'),
  ('art', 'Art & design'),
  ('coding', 'Coding'),
  ('environment', 'Environment'),
  ('study-skills', 'Study skills'),
  ('board-games', 'Board games')
on conflict (slug) do nothing;

insert into public.community_groups (id, title, summary, campus_slug, interest_slugs) values
  ('bweyogerere-study-sprint', 'Study Sprint Circle', 'A friendly space for quiet study goals and sharing reading tips.', 'bweyogerere', array['study-skills', 'reading']),
  ('bweyogerere-weekend-football', 'Weekend Football', 'Talk formations, favorite teams, and the next friendly match.', 'bweyogerere', array['football']),
  ('namugongo-creative-corner', 'Creative Corner', 'Share small art ideas, playlists, and creative prompts.', 'namugongo', array['art', 'music']),
  ('namugongo-board-games', 'Board Game Break', 'Swap easy-to-learn game ideas for a relaxed break.', 'namugongo', array['board-games']),
  ('lugazi-green-steps', 'Green Steps Club', 'Collect simple ideas for caring for nearby shared spaces.', 'lugazi', array['environment', 'art']),
  ('lugazi-code-and-create', 'Code & Create', 'Beginner-friendly coding puzzles and project sketches.', 'lugazi', array['coding', 'study-skills'])
on conflict (id) do nothing;

insert into public.demo_members (id, display_name, campus_slug, interest_slugs, group_ids, is_fictional) values
  ('fictional-ari-example', 'Ari Example', 'bweyogerere', array['reading', 'coding'], array['bweyogerere-study-sprint'], true),
  ('fictional-kito-demo', 'Kito Demo', 'bweyogerere', array['football', 'music'], array['bweyogerere-weekend-football'], true),
  ('fictional-lumi-sample', 'Lumi Sample', 'namugongo', array['art', 'music'], array['namugongo-creative-corner'], true),
  ('fictional-nia-example', 'Nia Example', 'namugongo', array['reading', 'board-games'], array['namugongo-board-games'], true),
  ('fictional-ayo-sample', 'Ayo Sample', 'lugazi', array['environment', 'art'], array['lugazi-green-steps'], true),
  ('fictional-zuri-demo', 'Zuri Demo', 'lugazi', array['coding', 'study-skills'], array['lugazi-code-and-create'], true)
on conflict (id) do nothing;

alter table public.campuses enable row level security;
alter table public.interests enable row level security;
alter table public.community_groups enable row level security;
alter table public.demo_members enable row level security;

revoke all on table public.campuses, public.interests, public.community_groups, public.demo_members
  from public, anon, authenticated;
grant select on table public.campuses, public.interests, public.community_groups, public.demo_members
  to anon, authenticated;

create policy campuses_read_only_catalog on public.campuses
  for select to anon, authenticated using (true);
create policy interests_read_only_catalog on public.interests
  for select to anon, authenticated using (true);
create policy community_groups_read_only_catalog on public.community_groups
  for select to anon, authenticated using (true);
create policy demo_members_read_only_fictional_samples on public.demo_members
  for select to anon, authenticated using (is_fictional is true);

commit;
