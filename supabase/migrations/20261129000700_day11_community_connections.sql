-- Day 11: explicit, non-romantic, campus-only community connection requests.
-- Mukwanos means accepted community connections; this migration creates no dating,
-- swipe, romantic-like, match, Super Nkusiimye, direct-message, or chat action RPC.

begin;

create table public.community_connection_requests (
  request_id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references public.profiles (user_id) on delete cascade,
  recipient_user_id uuid not null references public.profiles (user_id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  responded_at timestamptz,
  constraint community_connection_requests_not_self
    check (requester_user_id <> recipient_user_id),
  constraint community_connection_requests_response_consistency
    check (
      (status = 'pending' and responded_at is null)
      or (status in ('accepted', 'rejected') and responded_at is not null)
    ),
  constraint community_connection_requests_directed_pair_unique
    unique (requester_user_id, recipient_user_id)
);

-- There is one relationship row per pair, regardless of which person requested first.
create unique index community_connection_requests_pair_unique
  on public.community_connection_requests (
    least(requester_user_id, recipient_user_id),
    greatest(requester_user_id, recipient_user_id)
  );
create index community_connection_requests_recipient_status_idx
  on public.community_connection_requests (recipient_user_id, status, created_at desc, request_id desc);
create index community_connection_requests_requester_status_idx
  on public.community_connection_requests (requester_user_id, status, created_at desc, request_id desc);

-- The replay ledger has no client table grants; successful operation responses are stored
-- as immutable outcomes so a lost network response can be retried without duplicating or changing it.
create table public.community_connection_idempotency (
  actor_user_id uuid not null references public.profiles (user_id) on delete cascade,
  idempotency_key uuid not null,
  operation text not null check (operation in ('request', 'accept', 'reject')),
  payload_id uuid not null,
  request_id uuid not null references public.community_connection_requests (request_id) on delete cascade,
  result_status text not null check (result_status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default clock_timestamp(),
  primary key (actor_user_id, idempotency_key)
);

alter table public.community_connection_requests enable row level security;
alter table public.community_connection_requests force row level security;
alter table public.community_connection_idempotency enable row level security;
alter table public.community_connection_idempotency force row level security;

revoke all on table public.community_connection_requests,
  public.community_connection_idempotency
  from public, anon, authenticated, service_role;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

-- Current pilot flags are intentionally impossible to turn on for any teen mode through
-- a routine or client write. A later product review must use a separate adult-only design.
create table private.product_feature_gates (
  feature_key text not null check (feature_key in (
    'dating_swipe', 'dating_like', 'dating_match', 'super_nkusiimye'
  )),
  audience_mode text not null default 'teen'
    check (audience_mode = 'teen'),
  enabled boolean not null default false
    check (enabled is false),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (feature_key, audience_mode)
);
alter table private.product_feature_gates enable row level security;
alter table private.product_feature_gates force row level security;
revoke all on table private.product_feature_gates from public, anon, authenticated, service_role;

insert into private.product_feature_gates (feature_key, audience_mode, enabled) values
  ('dating_swipe', 'teen', false),
  ('dating_like', 'teen', false),
  ('dating_match', 'teen', false),
  ('super_nkusiimye', 'teen', false)
on conflict (feature_key, audience_mode) do update set enabled = false;

create function private.assert_romantic_action_enabled(p_feature_key text, p_audience_mode text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_feature_key is null or p_feature_key not in (
    'dating_swipe', 'dating_like', 'dating_match', 'super_nkusiimye'
  ) then
    raise exception 'Unsupported romantic action.' using errcode = '22023';
  end if;

  -- Fail closed for every current or future teen mode, even if a caller changes the client.
  if p_audience_mode is null or pg_catalog.lower(p_audience_mode) like 'teen%' then
    raise exception 'Romantic actions are disabled.' using errcode = '42501';
  end if;

  -- No adult mode is enabled or supported in this build. A missing row is disabled.
  if not exists (
    select 1
      from private.product_feature_gates as gate
     where gate.feature_key = p_feature_key
       and gate.audience_mode = p_audience_mode
       and gate.enabled is true
  ) then
    raise exception 'Romantic actions are disabled.' using errcode = '42501';
  end if;
end;
$function$;
revoke all on function private.assert_romantic_action_enabled(text, text)
  from public, anon, authenticated, service_role;

create function private.connection_eligible_campus(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_campus_slug text;
begin
  select profile.campus_slug
    into v_campus_slug
    from public.profiles as profile
   where profile.user_id = p_user_id
     and profile.account_status = 'active'
     and profile.consent_state = 'accepted'
     and profile.consent_version = 'chapchap-onboarding-notice-v1'
     and profile.onboarding_completed_at is not null
     and profile.campus_slug is not null
     and profile.display_name is not null
     and profile.profile_visibility = 'campus';

  if not found then
    raise exception 'Community connections are not available for this account.' using errcode = '42501';
  end if;

  return v_campus_slug;
end;
$function$;
revoke all on function private.connection_eligible_campus(uuid)
  from public, anon, authenticated, service_role;

create function private.assert_no_connection_block(p_first_user_id uuid, p_second_user_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if exists (
    select 1
      from public.user_blocks as block_row
     where (block_row.blocker_user_id = p_first_user_id and block_row.blocked_user_id = p_second_user_id)
        or (block_row.blocker_user_id = p_second_user_id and block_row.blocked_user_id = p_first_user_id)
  ) then
    raise exception 'Community connection is not available.' using errcode = '42501';
  end if;
end;
$function$;
revoke all on function private.assert_no_connection_block(uuid, uuid)
  from public, anon, authenticated, service_role;

-- Block writes and connection writes lock the same profile rows in the same order. This
-- prevents a concurrent block insert from slipping between the server-side block check
-- and a request/accept transition.
create function private.lock_connection_block_pair_profiles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (new.blocker_user_id, new.blocked_user_id)
   order by profile.user_id
   for update;
  return new;
end;
$function$;
revoke all on function private.lock_connection_block_pair_profiles()
  from public, anon, authenticated, service_role;

create trigger user_blocks_lock_connection_pair
before insert on public.user_blocks
for each row execute function private.lock_connection_block_pair_profiles();

create function private.connection_idempotency_replay(
  p_actor_user_id uuid,
  p_idempotency_key uuid,
  p_operation text,
  p_payload_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_record public.community_connection_idempotency%rowtype;
begin
  select ledger.*
    into v_record
    from public.community_connection_idempotency as ledger
   where ledger.actor_user_id = p_actor_user_id
     and ledger.idempotency_key = p_idempotency_key;

  if not found then
    return null;
  end if;

  if v_record.operation is distinct from p_operation
    or v_record.payload_id is distinct from p_payload_id then
    raise exception 'Idempotency key was already used for another action.' using errcode = '23505';
  end if;

  return pg_catalog.jsonb_build_object(
    'requestId', v_record.request_id,
    'status', v_record.result_status,
    'idempotent', true
  );
end;
$function$;
revoke all on function private.connection_idempotency_replay(uuid, uuid, text, uuid)
  from public, anon, authenticated, service_role;

create function private.connection_store_idempotency(
  p_actor_user_id uuid,
  p_idempotency_key uuid,
  p_operation text,
  p_payload_id uuid,
  p_request_id uuid,
  p_result_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_inserted integer;
  v_record public.community_connection_idempotency%rowtype;
begin
  insert into public.community_connection_idempotency (
    actor_user_id, idempotency_key, operation, payload_id, request_id, result_status
  ) values (
    p_actor_user_id, p_idempotency_key, p_operation, p_payload_id, p_request_id, p_result_status
  ) on conflict (actor_user_id, idempotency_key) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 1 then
    return pg_catalog.jsonb_build_object(
      'requestId', p_request_id,
      'status', p_result_status,
      'idempotent', false
    );
  end if;

  select ledger.*
    into v_record
    from public.community_connection_idempotency as ledger
   where ledger.actor_user_id = p_actor_user_id
     and ledger.idempotency_key = p_idempotency_key;

  if not found
    or v_record.operation is distinct from p_operation
    or v_record.payload_id is distinct from p_payload_id then
    raise exception 'Idempotency key was already used for another action.' using errcode = '23505';
  end if;

  return pg_catalog.jsonb_build_object(
    'requestId', v_record.request_id,
    'status', v_record.result_status,
    'idempotent', true
  );
end;
$function$;
revoke all on function private.connection_store_idempotency(uuid, uuid, text, uuid, uuid, text)
  from public, anon, authenticated, service_role;

create function public.get_my_community_connections()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_accepted jsonb;
  v_incoming jsonb;
  v_outgoing jsonb;
  v_candidates jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  v_campus_slug := private.connection_eligible_campus(v_user_id);

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'requestId', request_row.request_id,
        'userId', peer.user_id,
        'displayName', peer.display_name,
        'createdAt', request_row.responded_at
      ) order by pg_catalog.lower(peer.display_name) collate "C", peer.user_id
    ),
    '[]'::jsonb
  )
    into v_accepted
    from public.community_connection_requests as request_row
    join public.profiles as peer
      on peer.user_id = case
        when request_row.requester_user_id = v_user_id then request_row.recipient_user_id
        else request_row.requester_user_id
      end
   where request_row.status = 'accepted'
     and (request_row.requester_user_id = v_user_id or request_row.recipient_user_id = v_user_id)
     and peer.account_status = 'active'
     and peer.consent_state = 'accepted'
     and peer.consent_version = 'chapchap-onboarding-notice-v1'
     and peer.onboarding_completed_at is not null
     and peer.campus_slug = v_campus_slug
     and peer.display_name is not null
     and peer.profile_visibility = 'campus'
     and not exists (
       select 1
         from public.user_blocks as block_row
        where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = peer.user_id)
           or (block_row.blocker_user_id = peer.user_id and block_row.blocked_user_id = v_user_id)
     );

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'requestId', request_row.request_id,
        'userId', peer.user_id,
        'displayName', peer.display_name,
        'createdAt', request_row.created_at
      ) order by request_row.created_at desc, request_row.request_id
    ),
    '[]'::jsonb
  )
    into v_incoming
    from public.community_connection_requests as request_row
    join public.profiles as peer on peer.user_id = request_row.requester_user_id
   where request_row.status = 'pending'
     and request_row.recipient_user_id = v_user_id
     and peer.account_status = 'active'
     and peer.consent_state = 'accepted'
     and peer.consent_version = 'chapchap-onboarding-notice-v1'
     and peer.onboarding_completed_at is not null
     and peer.campus_slug = v_campus_slug
     and peer.display_name is not null
     and peer.profile_visibility = 'campus'
     and not exists (
       select 1
         from public.user_blocks as block_row
        where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = peer.user_id)
           or (block_row.blocker_user_id = peer.user_id and block_row.blocked_user_id = v_user_id)
     );

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'requestId', request_row.request_id,
        'userId', peer.user_id,
        'displayName', peer.display_name,
        'createdAt', request_row.created_at
      ) order by request_row.created_at desc, request_row.request_id
    ),
    '[]'::jsonb
  )
    into v_outgoing
    from public.community_connection_requests as request_row
    join public.profiles as peer on peer.user_id = request_row.recipient_user_id
   where request_row.status = 'pending'
     and request_row.requester_user_id = v_user_id
     and peer.account_status = 'active'
     and peer.consent_state = 'accepted'
     and peer.consent_version = 'chapchap-onboarding-notice-v1'
     and peer.onboarding_completed_at is not null
     and peer.campus_slug = v_campus_slug
     and peer.display_name is not null
     and peer.profile_visibility = 'campus'
     and not exists (
       select 1
         from public.user_blocks as block_row
        where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = peer.user_id)
           or (block_row.blocker_user_id = peer.user_id and block_row.blocked_user_id = v_user_id)
     );

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object('userId', candidate.user_id, 'displayName', candidate.display_name)
      order by pg_catalog.lower(candidate.display_name) collate "C", candidate.user_id
    ),
    '[]'::jsonb
  )
    into v_candidates
    from (
      select profile.user_id, profile.display_name
        from public.profiles as profile
       where profile.user_id <> v_user_id
         and profile.account_status = 'active'
         and profile.consent_state = 'accepted'
         and profile.consent_version = 'chapchap-onboarding-notice-v1'
         and profile.onboarding_completed_at is not null
         and profile.campus_slug = v_campus_slug
         and profile.display_name is not null
         and profile.profile_visibility = 'campus'
         and not exists (
           select 1
             from public.user_blocks as block_row
            where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = profile.user_id)
               or (block_row.blocker_user_id = profile.user_id and block_row.blocked_user_id = v_user_id)
         )
         and not exists (
           select 1
             from public.community_connection_requests as request_row
            where (request_row.requester_user_id = v_user_id and request_row.recipient_user_id = profile.user_id)
               or (request_row.requester_user_id = profile.user_id and request_row.recipient_user_id = v_user_id)
         )
       order by pg_catalog.lower(profile.display_name) collate "C", profile.user_id
       limit 50
    ) as candidate;

  return pg_catalog.jsonb_build_object(
    'accepted', v_accepted,
    'incoming', v_incoming,
    'outgoing', v_outgoing,
    'candidates', v_candidates
  );
end;
$function$;

create function public.request_community_connection(p_target_user_id uuid, p_idempotency_key uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_user_campus text;
  v_target_campus text;
  v_existing public.community_connection_requests%rowtype;
  v_request_id uuid;
  v_status text;
  v_existing_pair boolean := false;
  v_replay jsonb;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_target_user_id is null or p_idempotency_key is null then
    raise exception 'A target and idempotency key are required.' using errcode = '22023';
  end if;
  if p_target_user_id = v_user_id then
    raise exception 'You cannot request a community connection with yourself.' using errcode = '22023';
  end if;

  -- Lock profiles in stable UUID order so concurrent reverse requests serialize safely.
  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (v_user_id, p_target_user_id)
   order by profile.user_id
   for update;

  v_user_campus := private.connection_eligible_campus(v_user_id);
  v_target_campus := private.connection_eligible_campus(p_target_user_id);
  if v_user_campus is distinct from v_target_campus then
    raise exception 'Community connections are limited to eligible people at your campus.' using errcode = '42501';
  end if;
  perform private.assert_no_connection_block(v_user_id, p_target_user_id);

  v_replay := private.connection_idempotency_replay(v_user_id, p_idempotency_key, 'request', p_target_user_id);
  if v_replay is not null then
    return v_replay;
  end if;

  select request_row.*
    into v_existing
    from public.community_connection_requests as request_row
   where (request_row.requester_user_id = v_user_id and request_row.recipient_user_id = p_target_user_id)
      or (request_row.requester_user_id = p_target_user_id and request_row.recipient_user_id = v_user_id)
   for update;

  if found then
    if v_existing.requester_user_id <> v_user_id then
      raise exception 'A community request already exists with this person.' using errcode = '23505';
    end if;
    v_request_id := v_existing.request_id;
    v_status := v_existing.status;
    v_existing_pair := true;
  else
    insert into public.community_connection_requests (requester_user_id, recipient_user_id)
    values (v_user_id, p_target_user_id)
    returning request_id, status into v_request_id, v_status;
  end if;

  v_result := private.connection_store_idempotency(
    v_user_id, p_idempotency_key, 'request', p_target_user_id, v_request_id, v_status
  );
  if v_existing_pair then
    return v_result || pg_catalog.jsonb_build_object('idempotent', true);
  end if;
  return v_result;
end;
$function$;

create function public.accept_community_connection(p_request_id uuid, p_idempotency_key uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_request public.community_connection_requests%rowtype;
  v_replay jsonb;
  v_user_campus text;
  v_peer_campus text;
  v_status text;
  v_existing_transition boolean := false;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_request_id is null or p_idempotency_key is null then
    raise exception 'A request and idempotency key are required.' using errcode = '22023';
  end if;

  select request_row.*
    into v_request
    from public.community_connection_requests as request_row
   where request_row.request_id = p_request_id;
  if not found or v_request.recipient_user_id <> v_user_id then
    raise exception 'Community request is not available.' using errcode = '42501';
  end if;

  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (v_request.requester_user_id, v_request.recipient_user_id)
   order by profile.user_id
   for update;

  select request_row.*
    into v_request
    from public.community_connection_requests as request_row
   where request_row.request_id = p_request_id
   for update;
  if not found or v_request.recipient_user_id <> v_user_id then
    raise exception 'Community request is not available.' using errcode = '42501';
  end if;

  v_user_campus := private.connection_eligible_campus(v_user_id);
  v_peer_campus := private.connection_eligible_campus(v_request.requester_user_id);
  if v_user_campus is distinct from v_peer_campus then
    raise exception 'Community connections are limited to eligible people at your campus.' using errcode = '42501';
  end if;
  perform private.assert_no_connection_block(v_user_id, v_request.requester_user_id);

  v_replay := private.connection_idempotency_replay(v_user_id, p_idempotency_key, 'accept', p_request_id);
  if v_replay is not null then
    return v_replay;
  end if;

  if v_request.status = 'rejected' then
    raise exception 'This community request has already been declined.' using errcode = '23505';
  end if;
  if v_request.status = 'pending' then
    update public.community_connection_requests
       set status = 'accepted',
           updated_at = clock_timestamp(),
           responded_at = clock_timestamp()
     where request_id = p_request_id
     returning status into v_status;
  else
    v_status := v_request.status;
    v_existing_transition := true;
  end if;

  v_result := private.connection_store_idempotency(
    v_user_id, p_idempotency_key, 'accept', p_request_id, p_request_id, v_status
  );
  if v_existing_transition then
    return v_result || pg_catalog.jsonb_build_object('idempotent', true);
  end if;
  return v_result;
end;
$function$;

create function public.reject_community_connection(p_request_id uuid, p_idempotency_key uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_request public.community_connection_requests%rowtype;
  v_replay jsonb;
  v_status text;
  v_existing_transition boolean := false;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_request_id is null or p_idempotency_key is null then
    raise exception 'A request and idempotency key are required.' using errcode = '22023';
  end if;

  v_replay := private.connection_idempotency_replay(v_user_id, p_idempotency_key, 'reject', p_request_id);
  if v_replay is not null then
    return v_replay;
  end if;

  select request_row.*
    into v_request
    from public.community_connection_requests as request_row
   where request_row.request_id = p_request_id;
  if not found or v_request.recipient_user_id <> v_user_id then
    raise exception 'Community request is not available.' using errcode = '42501';
  end if;

  perform profile.user_id
    from public.profiles as profile
   where profile.user_id in (v_request.requester_user_id, v_request.recipient_user_id)
   order by profile.user_id
   for update;

  select request_row.*
    into v_request
    from public.community_connection_requests as request_row
   where request_row.request_id = p_request_id
   for update;
  if not found or v_request.recipient_user_id <> v_user_id then
    raise exception 'Community request is not available.' using errcode = '42501';
  end if;

  if v_request.status = 'accepted' then
    raise exception 'An accepted community connection cannot be declined.' using errcode = '23505';
  end if;
  if v_request.status = 'pending' then
    update public.community_connection_requests
       set status = 'rejected',
           updated_at = clock_timestamp(),
           responded_at = clock_timestamp()
     where request_id = p_request_id
     returning status into v_status;
  else
    v_status := v_request.status;
    v_existing_transition := true;
  end if;

  v_result := private.connection_store_idempotency(
    v_user_id, p_idempotency_key, 'reject', p_request_id, p_request_id, v_status
  );
  if v_existing_transition then
    return v_result || pg_catalog.jsonb_build_object('idempotent', true);
  end if;
  return v_result;
end;
$function$;

revoke all on function public.get_my_community_connections() from public, anon, service_role;
revoke all on function public.request_community_connection(uuid, uuid) from public, anon, service_role;
revoke all on function public.accept_community_connection(uuid, uuid) from public, anon, service_role;
revoke all on function public.reject_community_connection(uuid, uuid) from public, anon, service_role;
grant execute on function public.get_my_community_connections() to authenticated;
grant execute on function public.request_community_connection(uuid, uuid) to authenticated;
grant execute on function public.accept_community_connection(uuid, uuid) to authenticated;
grant execute on function public.reject_community_connection(uuid, uuid) to authenticated;

commit;
