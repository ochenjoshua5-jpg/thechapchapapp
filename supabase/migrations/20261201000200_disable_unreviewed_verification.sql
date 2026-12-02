-- Disable client challenge access without deleting existing records or rewriting
-- the migration already merged into main. The Edge Function is also fail-closed.
-- This does not deploy anything or remove previously deployed service functions.
begin;
revoke all on table public.verification_challenges from public, anon, authenticated;
drop policy if exists verification_challenges_owner_can_read on public.verification_challenges;
drop policy if exists verification_challenges_owner_can_insert on public.verification_challenges;
drop policy if exists verification_challenges_no_client_write on public.verification_challenges;
commit;
