-- Moderator access and audited inspection; report review continues to use the existing audited RPC.
begin;
create function public.am_i_safety_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.safety_moderators m join public.profiles p on p.user_id = m.user_id
    where m.user_id = auth.uid() and m.role in ('moderator','safety_admin') and p.account_status = 'active'
  );
$$;
revoke all on function public.am_i_safety_moderator() from public, anon, authenticated, service_role;
grant execute on function public.am_i_safety_moderator() to authenticated;

create function public.inspect_safety_report_content(p_report_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_report public.safety_reports%rowtype;
  v_body text;
begin
  perform private.assert_safety_moderator(auth.uid());
  perform private.enforce_safety_rate_limit(auth.uid(), 'moderation', 120, interval '1 hour');
  select * into v_report from public.safety_reports where report_id = p_report_id;
  if not found then raise exception 'Report is not available.' using errcode = 'P0002'; end if;
  if v_report.target_type = 'post' then
    select body into v_body from public.community_posts where id = v_report.target_id::uuid;
  end if;
  perform private.append_safety_audit(auth.uid(), 'moderator', 'report_content_viewed',
    v_report.target_type, v_report.target_id, v_report.report_id, '{}'::jsonb);
  return pg_catalog.jsonb_build_object('targetType', v_report.target_type, 'body', v_body);
end;
$$;
revoke all on function public.inspect_safety_report_content(uuid) from public, anon, authenticated, service_role;
grant execute on function public.inspect_safety_report_content(uuid) to authenticated;
-- Serialize post creation with account suspension. Existing RPC checks alone are
-- not enough if a suspension commits concurrently between its check and insert.
create function private.guard_post_author_active() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  select account_status into v_status from public.profiles
    where user_id = new.author_user_id for update;
  if v_status is distinct from 'active' then
    raise exception 'UGC is not available for this account.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_post_author_active() from public, anon, authenticated, service_role;
create trigger community_posts_active_author before insert on public.community_posts
  for each row execute function private.guard_post_author_active();
commit;
