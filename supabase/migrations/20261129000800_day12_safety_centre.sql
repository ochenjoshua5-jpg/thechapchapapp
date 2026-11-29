-- Day 12: private reports, user blocks, moderator-only review, and append-only audit.
-- No moderator is provisioned here. No review-time promise or child-safety contact is configured.
-- Chat remains disabled; every existing peer surface must use the shared block guard.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

create table public.safety_reports (
  report_id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null,
  target_type text not null check (target_type in ('profile', 'post', 'group')),
  target_id text not null check (target_id = btrim(target_id) and char_length(target_id) between 1 and 80),
  subject_user_id uuid,
  category text not null check (category in (
    'harassment', 'bullying', 'inappropriate_content', 'spam',
    'impersonation', 'dangerous_content', 'other'
  )),
  details text check (details is null or (
    char_length(details) <= 500
    and octet_length(details) <= 2000
    and pg_catalog.translate(details, E'\n\t\r', '') !~ '[[:cntrl:]]'
  )),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  reviewed_by_user_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);
create index safety_reports_reporter_created_idx
  on public.safety_reports (reporter_user_id, created_at desc, report_id desc);
create index safety_reports_queue_idx
  on public.safety_reports (status, created_at, report_id);
create index safety_reports_subject_idx
  on public.safety_reports (subject_user_id, status, created_at desc);

alter table public.safety_reports enable row level security;
alter table public.safety_reports force row level security;
revoke all on table public.safety_reports from public, anon, authenticated, service_role;

-- Moderator identities are assigned out-of-band through a service-role-only RPC.
-- No moderator is inserted by this migration or implied by the presence of these APIs.
create table private.safety_moderators (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  role text not null check (role in ('moderator', 'safety_admin')),
  assigned_at timestamptz not null default clock_timestamp(),
  assigned_by_user_id uuid
);
alter table private.safety_moderators enable row level security;
alter table private.safety_moderators force row level security;
revoke all on table private.safety_moderators from public, anon, authenticated, service_role;

create table private.safety_audit_log (
  audit_id bigint generated always as identity primary key,
  actor_user_id uuid,
  actor_kind text not null check (actor_kind in ('user', 'moderator', 'service_role')),
  action text not null check (action = btrim(action) and char_length(action) between 1 and 80),
  target_type text not null check (target_type = btrim(target_type) and char_length(target_type) between 1 and 40),
  target_id text not null check (char_length(target_id) between 1 and 120),
  report_id uuid,
  metadata jsonb not null default '{}'::jsonb check (pg_catalog.jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default clock_timestamp()
);
create index safety_audit_target_created_idx
  on private.safety_audit_log (target_type, target_id, created_at desc);
create index safety_audit_report_created_idx
  on private.safety_audit_log (report_id, created_at desc)
  where report_id is not null;
alter table private.safety_audit_log enable row level security;
alter table private.safety_audit_log force row level security;
revoke all on table private.safety_audit_log from public, anon, authenticated, service_role;

-- Rate events are private and retained for seven days by opportunistic pruning.
create table private.safety_rate_events (
  event_id bigint generated always as identity primary key,
  actor_user_id uuid not null,
  operation text not null check (operation in ('report', 'block', 'moderation')),
  created_at timestamptz not null default clock_timestamp()
);
create index safety_rate_events_actor_operation_created_idx
  on private.safety_rate_events (actor_user_id, operation, created_at desc);
create index safety_rate_events_created_idx
  on private.safety_rate_events (created_at);
alter table private.safety_rate_events enable row level security;
alter table private.safety_rate_events force row level security;
revoke all on table private.safety_rate_events from public, anon, authenticated, service_role;

create function private.append_safety_audit(
  p_actor_user_id uuid,
  p_actor_kind text,
  p_action text,
  p_target_type text,
  p_target_id text,
  p_report_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_actor_kind is null or p_actor_kind not in ('user', 'moderator', 'service_role')
    or p_action is null or pg_catalog.length(pg_catalog.btrim(p_action)) not between 1 and 80
    or p_target_type is null or pg_catalog.length(pg_catalog.btrim(p_target_type)) not between 1 and 40
    or p_target_id is null or pg_catalog.length(p_target_id) not between 1 and 120
    or p_metadata is null or pg_catalog.jsonb_typeof(p_metadata) is distinct from 'object' then
    raise exception 'Invalid audit event.' using errcode = '22023';
  end if;

  insert into private.safety_audit_log (
    actor_user_id, actor_kind, action, target_type, target_id, report_id, metadata
  ) values (
    p_actor_user_id, p_actor_kind, p_action, p_target_type, p_target_id, p_report_id, p_metadata
  );
end;
$function$;
revoke all on function private.append_safety_audit(uuid, text, text, text, text, uuid, jsonb)
  from public, anon, authenticated, service_role;

create function private.reject_safety_audit_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  raise exception 'Safety audit records are append-only.' using errcode = '42501';
end;
$function$;
revoke all on function private.reject_safety_audit_mutation() from public, anon, authenticated, service_role;
create trigger safety_audit_is_append_only
before update or delete on private.safety_audit_log
for each row execute function private.reject_safety_audit_mutation();

create function private.safety_actor_campus(p_actor_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_campus_slug text;
begin
  if p_actor_user_id is null or auth.uid() is distinct from p_actor_user_id then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select profile.campus_slug
    into v_campus_slug
    from public.profiles as profile
   where profile.user_id = p_actor_user_id
     and profile.account_status = 'active'
     and profile.consent_state = 'accepted'
     and profile.consent_version = 'chapchap-onboarding-notice-v1'
     and profile.onboarding_completed_at is not null
     and profile.campus_slug is not null;

  if not found then
    raise exception 'Safety actions are not available for this account.' using errcode = '42501';
  end if;

  return v_campus_slug;
end;
$function$;
revoke all on function private.safety_actor_campus(uuid) from public, anon, authenticated, service_role;

create function private.enforce_safety_rate_limit(
  p_actor_user_id uuid,
  p_operation text,
  p_limit integer,
  p_window interval
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_recent_count integer;
begin
  if p_actor_user_id is null
    or p_operation is null or p_operation not in ('report', 'block', 'moderation')
    or p_limit is null or p_limit < 1
    or p_window is null or p_window <= interval '0 seconds' then
    raise exception 'Invalid rate-limit configuration.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_actor_user_id::text || ':' || p_operation, 12012026)
  );

  delete from private.safety_rate_events
   where created_at < clock_timestamp() - interval '7 days';

  select pg_catalog.count(*)::integer
    into v_recent_count
    from private.safety_rate_events as event_row
   where event_row.actor_user_id = p_actor_user_id
     and event_row.operation = p_operation
     and event_row.created_at >= clock_timestamp() - p_window;

  if v_recent_count >= p_limit then
    raise exception 'Safety action rate limit reached. Try again later.' using errcode = 'P0001';
  end if;

  insert into private.safety_rate_events (actor_user_id, operation)
  values (p_actor_user_id, p_operation);
end;
$function$;
revoke all on function private.enforce_safety_rate_limit(uuid, text, integer, interval)
  from public, anon, authenticated, service_role;

create function private.assert_safety_moderator(p_moderator_user_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if p_moderator_user_id is null
    or auth.uid() is distinct from p_moderator_user_id
    or not exists (
      select 1
        from private.safety_moderators as moderator
        join public.profiles as profile on profile.user_id = moderator.user_id
       where moderator.user_id = p_moderator_user_id
         and moderator.role in ('moderator', 'safety_admin')
         and profile.account_status = 'active'
    ) then
    raise exception 'Authorized safety moderator required.' using errcode = '42501';
  end if;
end;
$function$;
revoke all on function private.assert_safety_moderator(uuid) from public, anon, authenticated, service_role;

create function private.resolve_safety_target(
  p_actor_user_id uuid,
  p_target_type text,
  p_target_id text
)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_actor_campus text;
  v_subject_user_id uuid;
  v_target_campus text;
begin
  v_actor_campus := private.safety_actor_campus(p_actor_user_id);

  if p_target_type is null or p_target_id is null or p_target_id <> pg_catalog.btrim(p_target_id) then
    raise exception 'Safety target is not available.' using errcode = '42501';
  end if;

  if p_target_type = 'profile' then
    if pg_catalog.length(p_target_id) <> 36
      or p_target_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    select profile.user_id
      into v_subject_user_id
      from public.profiles as profile
     where profile.user_id = p_target_id::uuid
       and profile.user_id <> p_actor_user_id
       and profile.account_status = 'active'
       and profile.consent_state = 'accepted'
       and profile.consent_version = 'chapchap-onboarding-notice-v1'
       and profile.onboarding_completed_at is not null
       and profile.display_name is not null
       and profile.profile_visibility = 'campus'
       and profile.campus_slug = v_actor_campus;
    if not found then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    return v_subject_user_id;
  elsif p_target_type = 'post' then
    if pg_catalog.length(p_target_id) <> 36
      or p_target_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    select post.author_user_id, post.campus_slug
      into v_subject_user_id, v_target_campus
      from public.community_posts as post
      join public.profiles as author
        on author.user_id = post.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
       and author.onboarding_completed_at is not null
       and author.campus_slug = post.campus_slug
     where post.id = p_target_id::uuid
       and post.moderation_state = 'approved';
    if not found or v_target_campus is distinct from v_actor_campus
      or v_subject_user_id = p_actor_user_id then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    return v_subject_user_id;
  elsif p_target_type = 'group' then
    if pg_catalog.length(p_target_id) not between 1 and 80
      or p_target_id !~ '^[A-Za-z0-9_-]+$' then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    select group_row.created_by_user_id, group_row.campus_slug
      into v_subject_user_id, v_target_campus
      from public.interest_groups as group_row
     where group_row.id = p_target_id
       and group_row.moderation_status = 'approved';
    if not found then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    if v_subject_user_id is not null then
      if v_subject_user_id = p_actor_user_id
        or not exists (
          select 1
            from public.profiles as author
           where author.user_id = v_subject_user_id
             and author.account_status = 'active'
             and author.consent_state = 'accepted'
             and author.onboarding_completed_at is not null
             and author.campus_slug = v_target_campus
             and author.display_name is not null
             and author.profile_visibility = 'campus'
        ) then
        raise exception 'Safety target is not available.' using errcode = '42501';
      end if;
    end if;
    return v_subject_user_id;
  else
    raise exception 'Unsupported safety target.' using errcode = '22023';
  end if;
end;
$function$;
revoke all on function private.resolve_safety_target(uuid, text, text) from public, anon, authenticated, service_role;

-- A block clears existing connection requests/accepted relationships, while Discover, Feed,
-- and future chat eligibility checks share the bidirectional user_blocks pair guard.
create function private.block_safety_user(p_actor_user_id uuid, p_target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_cleared integer;
begin
  perform private.safety_actor_campus(p_actor_user_id);
  if p_target_user_id is null or p_target_user_id = p_actor_user_id then
    raise exception 'That person cannot be blocked.' using errcode = '22023';
  end if;

  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (p_actor_user_id, p_target_user_id)
   order by profile.user_id
   for update;
  if (select pg_catalog.count(*) from public.profiles as profile
       where profile.user_id in (p_actor_user_id, p_target_user_id)) <> 2 then
    raise exception 'Safety target is not available.' using errcode = '42501';
  end if;

  perform private.enforce_safety_rate_limit(p_actor_user_id, 'block', 30, interval '1 hour');
  insert into public.user_blocks (blocker_user_id, blocked_user_id)
  values (p_actor_user_id, p_target_user_id)
  on conflict (blocker_user_id, blocked_user_id) do nothing;
  update public.community_connection_requests as request_row
     set status = 'rejected',
         updated_at = clock_timestamp(),
         responded_at = clock_timestamp()
   where request_row.status in ('pending', 'accepted')
     and (
       (request_row.requester_user_id = p_actor_user_id and request_row.recipient_user_id = p_target_user_id)
       or (request_row.requester_user_id = p_target_user_id and request_row.recipient_user_id = p_actor_user_id)
     );
  get diagnostics v_cleared = row_count;
  update public.community_connection_idempotency as ledger
     set result_status = 'rejected'
    from public.community_connection_requests as request_row
   where request_row.request_id = ledger.request_id
     and request_row.status = 'rejected'
     and ledger.result_status <> 'rejected'
     and (
       (request_row.requester_user_id = p_actor_user_id and request_row.recipient_user_id = p_target_user_id)
       or (request_row.requester_user_id = p_target_user_id and request_row.recipient_user_id = p_actor_user_id)
     );
  if v_cleared > 0 then
    perform private.append_safety_audit(
      p_actor_user_id, 'user', 'connection_cleared_by_block', 'user_pair',
      p_actor_user_id::text || ':' || p_target_user_id::text, null,
      pg_catalog.jsonb_build_object('clearedRequestCount', v_cleared)
    );
  end if;

  return true;
end;
$function$;
revoke all on function private.block_safety_user(uuid, uuid) from public, anon, authenticated, service_role;

create function private.audit_user_block_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' then
    perform private.append_safety_audit(
      new.blocker_user_id, 'user', 'user_blocked', 'profile', new.blocked_user_id::text, null, '{}'::jsonb
    );
    return new;
  end if;

  perform private.append_safety_audit(
    old.blocker_user_id, 'user', 'user_unblocked', 'profile', old.blocked_user_id::text, null, '{}'::jsonb
  );
  return old;
end;
$function$;
revoke all on function private.audit_user_block_change() from public, anon, authenticated, service_role;
create trigger safety_audit_user_block_changes
after insert or delete on public.user_blocks
for each row execute function private.audit_user_block_change();

-- The legacy Day 7 direct policies are not sufficient for rate limiting or auditability.
-- Clients can read their own block list, but all writes now go through the validated RPCs.
drop policy if exists user_blocks_owner_can_insert on public.user_blocks;
drop policy if exists user_blocks_owner_can_delete on public.user_blocks;
revoke insert, update, delete, truncate, references, trigger on table public.user_blocks from public, anon, authenticated, service_role;
grant select on table public.user_blocks to authenticated;

create function public.get_safety_target_capabilities(p_target_type text, p_target_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_subject_user_id uuid;
begin
  v_subject_user_id := private.resolve_safety_target(auth.uid(), p_target_type, p_target_id);
  return pg_catalog.jsonb_build_object('canBlock', v_subject_user_id is not null);
end;
$function$;

create function public.block_safety_target(p_target_type text, p_target_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_user_id uuid := auth.uid();
  v_subject_user_id uuid;
begin
  v_subject_user_id := private.resolve_safety_target(v_actor_user_id, p_target_type, p_target_id);
  if v_subject_user_id is null then
    raise exception 'This item is not linked to a blockable person.' using errcode = '22023';
  end if;
  perform private.block_safety_user(v_actor_user_id, v_subject_user_id);
  return pg_catalog.jsonb_build_object('blocked', true);
end;
$function$;

create function public.unblock_safety_user(p_blocked_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_user_id uuid := auth.uid();
  v_deleted integer;
begin
  perform private.safety_actor_campus(v_actor_user_id);
  if p_blocked_user_id is null or p_blocked_user_id = v_actor_user_id then
    raise exception 'That unblock request is not valid.' using errcode = '22023';
  end if;
  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (v_actor_user_id, p_blocked_user_id)
   order by profile.user_id
   for update;
  perform private.enforce_safety_rate_limit(v_actor_user_id, 'block', 30, interval '1 hour');

  delete from public.user_blocks
   where blocker_user_id = v_actor_user_id
     and blocked_user_id = p_blocked_user_id;
  get diagnostics v_deleted = row_count;
  return pg_catalog.jsonb_build_object('unblocked', v_deleted = 1);
end;
$function$;

create function public.create_safety_report(
  p_target_type text,
  p_target_id text,
  p_category text,
  p_details text default null,
  p_block_subject boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_user_id uuid := auth.uid();
  v_subject_user_id uuid;
  v_details text;
  v_report_id uuid;
  v_created_at timestamptz;
  v_blocked boolean := false;
begin
  if p_category is null or p_category not in (
    'harassment', 'bullying', 'inappropriate_content', 'spam',
    'impersonation', 'dangerous_content', 'other'
  ) then
    raise exception 'Choose a valid report reason.' using errcode = '22023';
  end if;
  if p_block_subject is null then
    raise exception 'Invalid safety request.' using errcode = '22023';
  end if;

  v_details := nullif(pg_catalog.btrim(coalesce(p_details, '')), '');
  if v_details is not null and (
    pg_catalog.char_length(v_details) > 500
    or pg_catalog.octet_length(v_details) > 2000
    or pg_catalog.translate(v_details, E'\n\t\r', '') ~ '[[:cntrl:]]'
  ) then
    raise exception 'Additional details must be 500 characters or fewer.' using errcode = '22023';
  end if;

  v_subject_user_id := private.resolve_safety_target(v_actor_user_id, p_target_type, p_target_id);
  perform private.enforce_safety_rate_limit(v_actor_user_id, 'report', 5, interval '1 hour');

  if p_block_subject then
    if v_subject_user_id is null then
      raise exception 'This item is not linked to a blockable person.' using errcode = '22023';
    end if;
    v_blocked := private.block_safety_user(v_actor_user_id, v_subject_user_id);
  end if;

  insert into public.safety_reports (
    reporter_user_id, target_type, target_id, subject_user_id, category, details
  ) values (
    v_actor_user_id, p_target_type, p_target_id, v_subject_user_id, p_category, v_details
  ) returning report_id, created_at into v_report_id, v_created_at;

  perform private.append_safety_audit(
    v_actor_user_id, 'user', 'report_created', p_target_type, p_target_id, v_report_id,
    pg_catalog.jsonb_build_object('category', p_category, 'blockRequested', p_block_subject)
  );

  return pg_catalog.jsonb_build_object(
    'reportId', v_report_id,
    'status', 'open',
    'createdAt', v_created_at,
    'blocked', v_blocked
  );
end;
$function$;

create function public.get_my_safety_centre()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_actor_user_id uuid := auth.uid();
  v_reports jsonb;
  v_blocked_users jsonb;
begin
  perform private.safety_actor_campus(v_actor_user_id);

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'reportId', report.report_id,
        'status', report.status,
        'createdAt', report.created_at,
        'updatedAt', report.updated_at
      ) order by report.created_at desc, report.report_id desc
    ),
    '[]'::jsonb
  )
    into v_reports
    from (
      select report_row.report_id, report_row.status, report_row.created_at, report_row.updated_at
        from public.safety_reports as report_row
       where report_row.reporter_user_id = v_actor_user_id
       order by report_row.created_at desc, report_row.report_id desc
       limit 100
    ) as report;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'userId', block_row.blocked_user_id,
        'displayName', coalesce(profile.display_name, 'Unavailable profile'),
        'createdAt', block_row.created_at
      ) order by pg_catalog.lower(coalesce(profile.display_name, 'Unavailable profile')) collate "C",
               block_row.blocked_user_id
    ),
    '[]'::jsonb
  )
    into v_blocked_users
    from public.user_blocks as block_row
    left join public.profiles as profile on profile.user_id = block_row.blocked_user_id
   where block_row.blocker_user_id = v_actor_user_id;

  return pg_catalog.jsonb_build_object(
    'reports', v_reports,
    'blockedUsers', v_blocked_users
  );
end;
$function$;

create function public.assign_safety_moderator(p_user_id uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_previous_role text;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Trusted safety administrator required.' using errcode = '42501';
  end if;
  if p_user_id is null or p_role is null or p_role not in ('moderator', 'safety_admin') then
    raise exception 'Invalid safety role assignment.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.profiles as profile
     where profile.user_id = p_user_id and profile.account_status = 'active'
  ) then
    raise exception 'Safety moderator account is not available.' using errcode = '42501';
  end if;

  select moderator.role into v_previous_role
    from private.safety_moderators as moderator
   where moderator.user_id = p_user_id
   for update;

  insert into private.safety_moderators (user_id, role, assigned_by_user_id)
  values (p_user_id, p_role, auth.uid())
  on conflict (user_id) do update
    set role = excluded.role,
        assigned_at = clock_timestamp(),
        assigned_by_user_id = excluded.assigned_by_user_id;

  if v_previous_role is distinct from p_role then
    perform private.append_safety_audit(
      auth.uid(), 'service_role', 'moderator_role_assigned', 'profile', p_user_id::text, null,
      pg_catalog.jsonb_build_object('role', p_role)
    );
  end if;
  return pg_catalog.jsonb_build_object('assigned', true);
end;
$function$;

create function public.revoke_safety_moderator(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_previous_role text;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Trusted safety administrator required.' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'Invalid safety role assignment.' using errcode = '22023';
  end if;

  delete from private.safety_moderators as moderator
   where moderator.user_id = p_user_id
   returning moderator.role into v_previous_role;
  if found then
    perform private.append_safety_audit(
      auth.uid(), 'service_role', 'moderator_role_revoked', 'profile', p_user_id::text, null,
      pg_catalog.jsonb_build_object('previousRole', v_previous_role)
    );
  end if;
  return pg_catalog.jsonb_build_object('revoked', found);
end;
$function$;

create function public.get_safety_review_queue(p_status text default 'open', p_page_size integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_moderator_user_id uuid := auth.uid();
  v_reports jsonb;
begin
  perform private.assert_safety_moderator(v_moderator_user_id);
  if p_status is null or p_status not in ('open', 'actioned', 'dismissed', 'all')
    or p_page_size is null or p_page_size < 1 or p_page_size > 50 then
    raise exception 'Invalid moderation queue filter.' using errcode = '22023';
  end if;
  perform private.enforce_safety_rate_limit(v_moderator_user_id, 'moderation', 120, interval '1 hour');

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'reportId', report.report_id,
        'reporterUserId', report.reporter_user_id,
        'targetType', report.target_type,
        'targetId', report.target_id,
        'subjectUserId', report.subject_user_id,
        'category', report.category,
        'details', report.details,
        'status', report.status,
        'createdAt', report.created_at,
        'updatedAt', report.updated_at
      ) order by report.created_at, report.report_id
    ),
    '[]'::jsonb
  )
    into v_reports
    from (
      select report_row.*
        from public.safety_reports as report_row
       where p_status = 'all' or report_row.status = p_status
       order by report_row.created_at, report_row.report_id
       limit p_page_size
    ) as report;

  return pg_catalog.jsonb_build_object('reports', v_reports);
end;
$function$;

create function public.review_safety_report(
  p_report_id uuid,
  p_decision text,
  p_moderator_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_moderator_user_id uuid := auth.uid();
  v_report public.safety_reports%rowtype;
  v_note text;
  v_next_status text;
  v_action text;
begin
  perform private.assert_safety_moderator(v_moderator_user_id);
  if p_report_id is null or p_decision is null
    or p_decision not in ('dismiss', 'remove_content', 'suspend_account') then
    raise exception 'Invalid moderation action.' using errcode = '22023';
  end if;
  v_note := nullif(pg_catalog.btrim(coalesce(p_moderator_note, '')), '');
  if v_note is not null and (
    pg_catalog.char_length(v_note) > 500
    or pg_catalog.octet_length(v_note) > 2000
    or pg_catalog.translate(v_note, E'\n\t\r', '') ~ '[[:cntrl:]]'
  ) then
    raise exception 'Moderator note must be 500 characters or fewer.' using errcode = '22023';
  end if;
  perform private.enforce_safety_rate_limit(v_moderator_user_id, 'moderation', 120, interval '1 hour');

  select report_row.*
    into v_report
    from public.safety_reports as report_row
   where report_row.report_id = p_report_id
   for update;
  if not found then
    raise exception 'Report is not available.' using errcode = 'P0002';
  end if;
  if v_report.status <> 'open' then
    raise exception 'This report has already been reviewed.' using errcode = '23505';
  end if;

  if p_decision = 'remove_content' then
    if v_report.target_type = 'post' then
      update public.community_posts
         set moderation_state = 'removed',
             moderated_at = clock_timestamp(),
             updated_at = clock_timestamp()
       where id = v_report.target_id::uuid
         and moderation_state in ('pending', 'approved');
      if not found and not exists (
        select 1 from public.community_posts as post
         where post.id = v_report.target_id::uuid and post.moderation_state = 'removed'
      ) then
        raise exception 'Reported content is no longer available.' using errcode = 'P0002';
      end if;
    elsif v_report.target_type = 'group' then
      update public.interest_groups
         set moderation_status = 'removed', updated_at = clock_timestamp()
       where id = v_report.target_id
         and moderation_status in ('pending', 'approved', 'hidden');
      if not found and not exists (
        select 1 from public.interest_groups as group_row
         where group_row.id = v_report.target_id and group_row.moderation_status = 'removed'
      ) then
        raise exception 'Reported content is no longer available.' using errcode = 'P0002';
      end if;
    else
      raise exception 'This report does not refer to removable content.' using errcode = '22023';
    end if;
    v_next_status := 'actioned';
    v_action := 'report_content_removed';
  elsif p_decision = 'suspend_account' then
    if v_report.subject_user_id is null then
      raise exception 'This report is not linked to an account.' using errcode = '22023';
    end if;
    update public.profiles
       set account_status = 'suspended', updated_at = clock_timestamp()
     where user_id = v_report.subject_user_id
       and account_status = 'active';
    if not found and not exists (
      select 1 from public.profiles as profile
       where profile.user_id = v_report.subject_user_id and profile.account_status = 'suspended'
    ) then
      raise exception 'Reported account is no longer available.' using errcode = 'P0002';
    end if;
    v_next_status := 'actioned';
    v_action := 'report_account_suspended';
  else
    v_next_status := 'dismissed';
    v_action := 'report_dismissed';
  end if;

  update public.safety_reports
     set status = v_next_status,
         reviewed_by_user_id = v_moderator_user_id,
         updated_at = clock_timestamp()
   where report_id = p_report_id;

  perform private.append_safety_audit(
    v_moderator_user_id, 'moderator', v_action, v_report.target_type, v_report.target_id, v_report.report_id,
    pg_catalog.jsonb_build_object('decision', p_decision, 'moderatorNote', v_note)
  );

  return pg_catalog.jsonb_build_object(
    'reportId', v_report.report_id,
    'status', v_next_status,
    'decision', p_decision
  );
end;
$function$;

-- Content changes through either a human review action or the legacy trusted moderation service
-- are both recorded. Details/evidence are not copied into the audit trail.
create function private.audit_moderated_content_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_previous text;
  v_next text;
  v_target_type text;
  v_target_id text;
  v_action text;
  v_actor_kind text;
begin
  if tg_table_name = 'community_posts' then
    v_previous := old.moderation_state;
    v_next := new.moderation_state;
    v_target_type := 'post';
    v_target_id := new.id::text;
    v_action := 'community_post_moderated';
  else
    v_previous := old.moderation_status;
    v_next := new.moderation_status;
    v_target_type := 'group';
    v_target_id := new.id;
    v_action := 'community_group_moderated';
  end if;

  if v_previous is distinct from v_next then
    v_actor_kind := case when auth.role() = 'service_role' then 'service_role' else 'moderator' end;
    perform private.append_safety_audit(
      auth.uid(), v_actor_kind, v_action, v_target_type, v_target_id, null,
      pg_catalog.jsonb_build_object('from', v_previous, 'to', v_next)
    );
  end if;
  return new;
end;
$function$;
revoke all on function private.audit_moderated_content_change() from public, anon, authenticated, service_role;
create trigger safety_audit_community_post_moderation
after update of moderation_state on public.community_posts
for each row execute function private.audit_moderated_content_change();
create trigger safety_audit_community_group_moderation
after update of moderation_status on public.interest_groups
for each row execute function private.audit_moderated_content_change();

create function private.audit_profile_suspension()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.account_status is distinct from new.account_status and new.account_status = 'suspended' then
    perform private.append_safety_audit(
      auth.uid(),
      case when auth.role() = 'service_role' then 'service_role' else 'moderator' end,
      'account_suspended', 'profile', new.user_id::text, null,
      pg_catalog.jsonb_build_object('from', old.account_status, 'to', new.account_status)
    );
  end if;
  return new;
end;
$function$;
revoke all on function private.audit_profile_suspension() from public, anon, authenticated, service_role;
create trigger safety_audit_profile_suspension
after update of account_status on public.profiles
for each row execute function private.audit_profile_suspension();

-- Feed paging applies blocks before LIMIT/keyset pagination, so blocked posts cannot leak through
-- a stale cursor or merely disappear in the client after delivery.
create or replace function public.get_campus_feed(
  p_cursor text default null,
  p_page_size integer default 20
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text := public.ugc_private_actor_campus();
  v_cursor_payload jsonb;
  v_cursor_created_at timestamptz;
  v_cursor_id uuid;
  v_items jsonb;
  v_has_more boolean := false;
  v_last_created_at timestamptz;
  v_last_id uuid;
  v_next_cursor text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_page_size is null or p_page_size < 1 or p_page_size > 50 then
    raise exception 'Page size must be between 1 and 50.' using errcode = '22023';
  end if;

  if p_cursor is not null then
    if pg_catalog.length(p_cursor) = 0
      or pg_catalog.length(p_cursor) > 2048
      or p_cursor !~ '^[A-Za-z0-9_-]+$' then
      raise exception 'Invalid feed cursor.' using errcode = '22023';
    end if;

    begin
      v_cursor_payload := pg_catalog.convert_from(
        pg_catalog.decode(
          pg_catalog.translate(
            p_cursor || pg_catalog.repeat('=', (4 - pg_catalog.length(p_cursor) % 4) % 4),
            '-_',
            '+/'
          ),
          'base64'
        ),
        'UTF8'
      )::jsonb;
      if pg_catalog.jsonb_typeof(v_cursor_payload) is distinct from 'object'
        or v_cursor_payload ->> 'v' is distinct from '1'
        or v_cursor_payload ->> 'campus' is distinct from v_campus_slug
        or pg_catalog.jsonb_typeof(v_cursor_payload -> 'createdAt') is distinct from 'string'
        or pg_catalog.jsonb_typeof(v_cursor_payload -> 'id') is distinct from 'string' then
        raise exception 'Invalid feed cursor.' using errcode = '22023';
      end if;
      v_cursor_created_at := (v_cursor_payload ->> 'createdAt')::timestamptz;
      v_cursor_id := (v_cursor_payload ->> 'id')::uuid;
    exception when others then
      raise exception 'Invalid feed cursor.' using errcode = '22023';
    end;

    if v_cursor_created_at is null or v_cursor_id is null then
      raise exception 'Invalid feed cursor.' using errcode = '22023';
    end if;
  end if;

  with page_plus_one as (
    select post.id, post.post_kind, post.body, post.created_at
      from public.community_posts as post
      join public.profiles as author
        on author.user_id = post.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
       and author.onboarding_completed_at is not null
       and author.campus_slug = post.campus_slug
     where post.moderation_state = 'approved'
       and post.campus_slug = v_campus_slug
       and not exists (
         select 1
           from public.user_blocks as block_row
          where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = author.user_id)
             or (block_row.blocker_user_id = author.user_id and block_row.blocked_user_id = v_user_id)
       )
       and (
         v_cursor_created_at is null
         or (post.created_at, post.id) < (v_cursor_created_at, v_cursor_id)
       )
     order by post.created_at desc, post.id desc
     limit p_page_size + 1
  ),
  visible_page as (
    select page_row.*
      from page_plus_one as page_row
     order by page_row.created_at desc, page_row.id desc
     limit p_page_size
  )
  select
    coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', page_row.id,
          'kind', page_row.post_kind,
          'body', page_row.body,
          'createdAt', page_row.created_at,
          'moderationState', 'approved',
          'options', case
            when page_row.post_kind = 'poll' then (
              select coalesce(
                pg_catalog.jsonb_agg(
                  pg_catalog.jsonb_build_object(
                    'id', option_row.id,
                    'position', option_row.position,
                    'text', option_row.option_text
                  ) order by option_row.position
                ),
                '[]'::jsonb
              )
                from public.community_poll_options as option_row
               where option_row.post_id = page_row.id
            )
            else '[]'::jsonb
          end
        ) order by page_row.created_at desc, page_row.id desc
      ),
      '[]'::jsonb
    ),
    (select pg_catalog.count(*) > p_page_size from page_plus_one),
    (select page_row.created_at from visible_page as page_row order by page_row.created_at asc, page_row.id asc limit 1),
    (select page_row.id from visible_page as page_row order by page_row.created_at asc, page_row.id asc limit 1)
  into v_items, v_has_more, v_last_created_at, v_last_id
  from visible_page as page_row;

  if v_has_more and v_last_created_at is not null and v_last_id is not null then
    v_next_cursor := pg_catalog.rtrim(
      pg_catalog.translate(
        pg_catalog.replace(
          pg_catalog.encode(
            pg_catalog.convert_to(
              pg_catalog.jsonb_build_object(
                'v', 1,
                'campus', v_campus_slug,
                'createdAt', v_last_created_at,
                'id', v_last_id
              )::text,
              'UTF8'
            ),
            'base64'
          ),
          E'\n',
          ''
        ),
        '+/',
        '-_'
      ),
      '='
    );
  end if;

  return pg_catalog.jsonb_build_object('items', coalesce(v_items, '[]'::jsonb), 'nextCursor', v_next_cursor);
end;
$function$;

-- A stale client cannot react or vote after either side blocks the author.
create function private.lock_and_check_community_interaction_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_author_user_id uuid;
begin
  select post.author_user_id into v_author_user_id
    from public.community_posts as post
   where post.id = new.post_id;
  if not found then
    raise exception 'Post is not available for that action.' using errcode = '42501';
  end if;

  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (new.actor_user_id, v_author_user_id)
   order by profile.user_id
   for update;

  if exists (
    select 1 from public.user_blocks as block_row
     where (block_row.blocker_user_id = new.actor_user_id and block_row.blocked_user_id = v_author_user_id)
        or (block_row.blocker_user_id = v_author_user_id and block_row.blocked_user_id = new.actor_user_id)
  ) then
    raise exception 'Post is not available for that action.' using errcode = '42501';
  end if;
  return new;
end;
$function$;
revoke all on function private.lock_and_check_community_interaction_block() from public, anon, authenticated, service_role;
create trigger community_post_reactions_block_guard
before insert or update on public.community_post_reactions
for each row execute function private.lock_and_check_community_interaction_block();

create function private.lock_and_check_community_vote_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_author_user_id uuid;
begin
  select post.author_user_id into v_author_user_id
    from public.community_posts as post
   where post.id = new.post_id;
  if not found then
    raise exception 'Poll is not available for that vote.' using errcode = '42501';
  end if;

  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (new.voter_user_id, v_author_user_id)
   order by profile.user_id
   for update;

  if exists (
    select 1 from public.user_blocks as block_row
     where (block_row.blocker_user_id = new.voter_user_id and block_row.blocked_user_id = v_author_user_id)
        or (block_row.blocker_user_id = v_author_user_id and block_row.blocked_user_id = new.voter_user_id)
  ) then
    raise exception 'Poll is not available for that vote.' using errcode = '42501';
  end if;
  return new;
end;
$function$;
revoke all on function private.lock_and_check_community_vote_block() from public, anon, authenticated, service_role;
create trigger community_poll_votes_block_guard
before insert or update on public.community_poll_votes
for each row execute function private.lock_and_check_community_vote_block();

create function public.moderate_community_group(p_group_id text, p_moderation_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_previous_status text;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Authorized moderation service required.' using errcode = '42501';
  end if;
  if p_group_id is null or p_group_id !~ '^[A-Za-z0-9_-]{1,80}$'
    or p_moderation_status is null
    or p_moderation_status not in ('approved', 'rejected', 'removed', 'hidden') then
    raise exception 'Unsupported moderation transition.' using errcode = '22023';
  end if;

  select group_row.moderation_status into v_previous_status
    from public.interest_groups as group_row
   where group_row.id = p_group_id
   for update;
  if not found then
    raise exception 'Group not found.' using errcode = 'P0002';
  end if;
  if not (
    (v_previous_status = 'pending' and p_moderation_status in ('approved', 'rejected', 'removed', 'hidden'))
    or (v_previous_status = 'approved' and p_moderation_status in ('removed', 'hidden'))
  ) then
    raise exception 'Unsupported moderation transition.' using errcode = '22023';
  end if;

  update public.interest_groups
     set moderation_status = p_moderation_status, updated_at = clock_timestamp()
   where id = p_group_id;
end;
$function$;

revoke all on function public.get_safety_target_capabilities(text, text) from public, anon, authenticated, service_role;
revoke all on function public.block_safety_target(text, text) from public, anon, authenticated, service_role;
revoke all on function public.unblock_safety_user(uuid) from public, anon, authenticated, service_role;
revoke all on function public.create_safety_report(text, text, text, text, boolean) from public, anon, authenticated, service_role;
revoke all on function public.get_my_safety_centre() from public, anon, authenticated, service_role;
revoke all on function public.assign_safety_moderator(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.revoke_safety_moderator(uuid) from public, anon, authenticated, service_role;
revoke all on function public.get_safety_review_queue(text, integer) from public, anon, authenticated, service_role;
revoke all on function public.review_safety_report(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.moderate_community_group(text, text) from public, anon, authenticated, service_role;
revoke all on function public.get_campus_feed(text, integer) from public, anon, authenticated;

grant execute on function public.get_safety_target_capabilities(text, text) to authenticated;
grant execute on function public.block_safety_target(text, text) to authenticated;
grant execute on function public.unblock_safety_user(uuid) to authenticated;
grant execute on function public.create_safety_report(text, text, text, text, boolean) to authenticated;
grant execute on function public.get_my_safety_centre() to authenticated;
grant execute on function public.assign_safety_moderator(uuid, text) to service_role;
grant execute on function public.revoke_safety_moderator(uuid) to service_role;
grant execute on function public.get_safety_review_queue(text, integer) to authenticated;
grant execute on function public.review_safety_report(uuid, text, text) to authenticated;
grant execute on function public.moderate_community_group(text, text) to service_role;
grant execute on function public.get_campus_feed(text, integer) to authenticated;

comment on table public.safety_reports is
  'Private report evidence. No client table access; reporter status and moderator review use separate allow-listed RPCs.';
comment on table private.safety_audit_log is
  'Append-only safety action log. No user read/write grant; UPDATE/DELETE are rejected by trigger.';
comment on table private.safety_moderators is
  'Explicit moderator assignments provisioned only by trusted service role; this migration creates no assignments.';
comment on function public.get_my_safety_centre() is
  'Returns only the authenticated reporter own report IDs/status/timestamps and own outgoing block list; never report evidence or other reporter identity.';
comment on function public.get_safety_review_queue(text, integer) is
  'Moderator-only report evidence projection. Authorization is checked inside the SECURITY DEFINER function.';
comment on function public.get_campus_feed(text, integer) is
  'Approved same-campus feed with bidirectional blocks applied before pagination; no author identity is returned.';

commit;
