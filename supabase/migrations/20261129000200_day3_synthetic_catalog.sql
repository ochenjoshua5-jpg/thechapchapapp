-- Day 3 community catalogue.
-- Member directory entries are separate from authenticated accounts and profiles.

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

create table public.community_members (
  id text primary key,
  display_name text not null,
  campus_slug text not null references public.campuses(slug),
  interest_slugs text[] not null default '{}',
  group_ids text[] not null default '{}'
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

insert into public.community_members (id, display_name, campus_slug, interest_slugs, group_ids) values
  ('member-ari', 'Ari', 'bweyogerere', array['reading', 'coding'], array['bweyogerere-study-sprint']),
  ('member-kito', 'Kito', 'bweyogerere', array['football', 'music'], array['bweyogerere-weekend-football']),
  ('member-lumi', 'Lumi', 'namugongo', array['art', 'music'], array['namugongo-creative-corner']),
  ('member-nia', 'Nia', 'namugongo', array['reading', 'board-games'], array['namugongo-board-games']),
  ('member-ayo', 'Ayo', 'lugazi', array['environment', 'art'], array['lugazi-green-steps']),
  ('member-zuri', 'Zuri', 'lugazi', array['coding', 'study-skills'], array['lugazi-code-and-create'])
on conflict (id) do nothing;

alter table public.campuses enable row level security;
alter table public.interests enable row level security;
alter table public.community_groups enable row level security;
alter table public.community_members enable row level security;

revoke all on table public.campuses, public.interests, public.community_groups, public.community_members
  from public, anon, authenticated;
grant select on table public.campuses, public.interests, public.community_groups, public.community_members
  to anon, authenticated;

create policy campuses_read_only_catalog on public.campuses
  for select to anon, authenticated using (true);
create policy interests_read_only_catalog on public.interests
  for select to anon, authenticated using (true);
create policy community_groups_read_only_catalog on public.community_groups
  for select to anon, authenticated using (true);
create policy community_members_read_only_catalog on public.community_members
  for select to anon, authenticated using (true);

commit;
