-- In-app connection notices. No push service, names, message text or peer IDs.
begin;
create table public.community_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  kind text not null check (kind in ('mukwano_request', 'mukwano_accepted', 'post_reply', 'safety_update')),
  title text not null check (char_length(title) between 1 and 100),
  body text not null check (char_length(body) between 1 and 300),
  target_route text not null check (target_route in ('mukwanos', 'feed', 'safety')),
  is_read boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index community_notifications_owner_idx on public.community_notifications(user_id, created_at desc, id desc);
alter table public.community_notifications enable row level security;
alter table public.community_notifications force row level security;
revoke all on public.community_notifications from public, anon, authenticated, service_role;
grant select on public.community_notifications to authenticated;
create policy community_notifications_owner_select on public.community_notifications
  for select to authenticated using (user_id = (select auth.uid()));

create function private.notify_connection_transition() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.user_blocks b where
    (b.blocker_user_id = new.requester_user_id and b.blocked_user_id = new.recipient_user_id) or
    (b.blocker_user_id = new.recipient_user_id and b.blocked_user_id = new.requester_user_id)) then
    return new;
  end if;
  if tg_op = 'INSERT' and new.status = 'pending' then
    insert into public.community_notifications(user_id, kind, title, body, target_route)
    values (new.recipient_user_id, 'mukwano_request', 'New community request', 'You have a new community connection request.', 'mukwanos');
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    insert into public.community_notifications(user_id, kind, title, body, target_route)
    values (new.requester_user_id, 'mukwano_accepted', 'Community request accepted', 'A community connection request was accepted.', 'mukwanos');
  end if;
  return new;
end $$;
revoke all on function private.notify_connection_transition() from public, anon, authenticated, service_role;
create trigger community_connection_notification after insert or update of status on public.community_connection_requests
for each row execute function private.notify_connection_transition();

create function public.list_my_notifications() returns setof public.community_notifications
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  return query select n.* from public.community_notifications n where n.user_id = auth.uid()
    order by n.created_at desc, n.id desc limit 100;
end $$;
create function public.mark_notification_read(p_notification_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  update public.community_notifications set is_read = true where id = p_notification_id and user_id = auth.uid();
  if not found then raise exception 'Notification not available.' using errcode = '42501'; end if;
end $$;
create function public.mark_all_notifications_read() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  update public.community_notifications set is_read = true where user_id = auth.uid() and not is_read;
end $$;
revoke all on function public.list_my_notifications(), public.mark_notification_read(uuid), public.mark_all_notifications_read() from public, anon, authenticated, service_role;
grant execute on function public.list_my_notifications(), public.mark_notification_read(uuid), public.mark_all_notifications_read() to authenticated;
commit;
