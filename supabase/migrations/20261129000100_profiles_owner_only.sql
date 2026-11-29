-- Day 4: deliberately minimal private profile boundary.
-- No product/student fields are inferred from the unavailable PRD.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

-- Existing local test users get the same minimal row. No client can create or alter it.
insert into public.profiles (user_id)
select id
from auth.users
on conflict (user_id) do nothing;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_profile_for_auth_user() from public;
revoke all on function public.create_profile_for_auth_user() from anon, authenticated;

drop trigger if exists chapchap_profile_after_auth_user_insert on auth.users;
create trigger chapchap_profile_after_auth_user_insert
after insert on auth.users
for each row execute function public.create_profile_for_auth_user();

revoke all on table public.profiles from public;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "profile owner can read own row"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = user_id);
