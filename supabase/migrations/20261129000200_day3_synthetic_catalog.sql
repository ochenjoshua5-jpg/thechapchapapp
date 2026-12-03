-- Day 3 community catalogue. Reference rows only: campuses and interests.
-- Sample groups and fictional member rows were removed for production (no demo data).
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
