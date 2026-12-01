-- Day 2: school verification challenges and consent boundary support.
-- verification_challenges are issued by designated school staff and validated
-- server-only by the verify-school-membership Edge Function.
-- The client never submits a user ID, roster, or admission number here.

begin;

create table if not exists public.campuses (
  slug text primary key check (slug = btrim(slug) and char_length(slug) between 1 and 80),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
  code text unique not null check (code = btrim(code) and char_length(code) between 1 and 20),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.campuses enable row level security;
alter table public.campuses force row level security;

revoke all on table public.campuses from public, anon, authenticated;
grant select on table public.campuses to authenticated;

create policy campuses_active_readable_by_authenticated
  on public.campuses for select to authenticated
  using (is_active = true);

-- Seed the three in-scope campuses if not already present.
insert into public.campuses (slug, name, code, is_active) values
  ('bweyogerere', 'Bweyogerere Campus', 'BWY', true),
  ('namugongo', 'Namugongo Campus', 'NAM', true),
  ('lugazi', 'Lugazi Campus', 'LUG', true)
on conflict (slug) do nothing;

create table if not exists public.verification_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  campus_id uuid references public.campuses (id) on delete cascade,
  code text not null check (code = btrim(code) and char_length(code) between 1 and 32),
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'rejected')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

alter table public.verification_challenges enable row level security;
alter table public.verification_challenges force row level security;

revoke all on table public.verification_challenges from public, anon, authenticated;

create policy verification_challenges_owner_can_read
  on public.verification_challenges for select to authenticated
  using ((select auth.uid()) = user_id);

create policy verification_challenges_owner_can_insert
  on public.verification_challenges for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Clients cannot update or delete challenges directly; the Edge Function handles status transitions.
create policy verification_challenges_no_client_write
  on public.verification_challenges for all to authenticated
  using (false) with check (false);

commit;
