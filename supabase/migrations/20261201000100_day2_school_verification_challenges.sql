-- Day 2: school verification challenges and consent boundary support.
-- verification_challenges are issued by designated school staff and validated
-- server-only by the verify-school-membership Edge Function.
-- The client never submits a user ID, roster, or admission number here.
--
-- Schema note: public.campuses already exists from Day 3 (slug is the PK).
-- This migration adds the verification columns if absent, then creates
-- verification_challenges keyed to campuses.slug (not a campuses.id, which
-- does not exist in this schema).

begin;

-- The campuses catalog already exists from Day 3. Add verification columns
-- if they are not yet present, without touching the existing slug/label data.
alter table public.campuses
  add column if not exists code text unique,
  add column if not exists is_active boolean not null default true;

-- Seed/update the three in-scope campuses with verification metadata.
insert into public.campuses (slug, label, code, is_active) values
  ('bweyogerere', 'Bweyogerere', 'BWY', true),
  ('namugongo', 'Namugongo', 'NAM', true),
  ('lugazi', 'Lugazi', 'LUG', true)
on conflict (slug) do update set
  label = excluded.label,
  code = excluded.code,
  is_active = excluded.is_active;

create table if not exists public.verification_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  campus_slug text not null references public.campuses (slug) on delete cascade,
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
