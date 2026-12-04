-- Forward-only. Private 1:1 chat for accepted community connections (Mukwanos).
-- Access is decided server-side on every read, send and subscribe by private.chat_access_allowed:
--   * both accounts active, consented, onboarded, with a display name;
--   * an accepted community_connection_requests row for the pair;
--   * no user_blocks row in either direction.
-- Blocking or suspending an account therefore revokes access on the next request. Realtime
-- broadcasts carry identifiers only; the client re-reads content through the RPCs above.
begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.profiles (user_id) on delete cascade,
  user_high uuid not null references public.profiles (user_id) on delete cascade,
  connection_request_id uuid not null unique references public.community_connection_requests (request_id) on delete cascade,
  last_message_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  constraint chat_conversations_pair_order check (user_low < user_high),
  constraint chat_conversations_pair_unique unique (user_low, user_high)
);

create table public.chat_conversation_members (
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  last_read_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  primary key (conversation_id, user_id)
);
create index chat_conversation_members_user_idx on public.chat_conversation_members (user_id, conversation_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  sender_user_id uuid not null references public.profiles (user_id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500 and body !~ '[[:cntrl:]]'),
  idempotency_key uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  constraint chat_messages_sender_idempotency unique (sender_user_id, idempotency_key)
);
create index chat_messages_conversation_idx on public.chat_messages (conversation_id, created_at desc, id desc);
create index chat_messages_sender_recent_idx on public.chat_messages (sender_user_id, created_at desc);

alter table public.chat_conversations enable row level security;
alter table public.chat_conversations force row level security;
alter table public.chat_conversation_members enable row level security;
alter table public.chat_conversation_members force row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_messages force row level security;

revoke all on public.chat_conversations, public.chat_conversation_members, public.chat_messages
  from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Access predicate (the single source of truth for chat authorization)
-- ---------------------------------------------------------------------------
create function private.chat_access_allowed(p_user_id uuid, p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user_id is not null and exists (
    select 1
      from public.chat_conversations as c
      join public.chat_conversation_members as m
        on m.conversation_id = c.id and m.user_id = p_user_id
      join public.community_connection_requests as r
        on r.request_id = c.connection_request_id
      join public.profiles as me
        on me.user_id = p_user_id
      join public.profiles as peer
        on peer.user_id = case when c.user_low = p_user_id then c.user_high else c.user_low end
     where c.id = p_conversation_id
       and r.status = 'accepted'
       and me.account_status = 'active'
       and me.consent_state = 'accepted'
       and me.consent_version = 'chapchap-onboarding-notice-v1'
       and me.onboarding_completed_at is not null
       and me.display_name is not null
       and peer.account_status = 'active'
       and peer.consent_state = 'accepted'
       and peer.consent_version = 'chapchap-onboarding-notice-v1'
       and peer.onboarding_completed_at is not null
       and peer.display_name is not null
       and not exists (
         select 1
           from public.user_blocks as b
          where (b.blocker_user_id = c.user_low and b.blocked_user_id = c.user_high)
             or (b.blocker_user_id = c.user_high and b.blocked_user_id = c.user_low)
       )
  );
$$;
revoke all on function private.chat_access_allowed(uuid, uuid) from public, anon, service_role;
grant usage on schema private to authenticated;
grant execute on function private.chat_access_allowed(uuid, uuid) to authenticated;

-- Row-level policies: direct reads are limited to the same predicate the RPCs use.
grant select on public.chat_conversations, public.chat_conversation_members, public.chat_messages to authenticated;
create policy chat_conversations_participant_select on public.chat_conversations
  for select to authenticated using (private.chat_access_allowed((select auth.uid()), id));
create policy chat_members_participant_select on public.chat_conversation_members
  for select to authenticated using (private.chat_access_allowed((select auth.uid()), conversation_id));
create policy chat_messages_participant_select on public.chat_messages
  for select to authenticated using (private.chat_access_allowed((select auth.uid()), conversation_id));

-- ---------------------------------------------------------------------------
-- Realtime: private channel per conversation, authorized by the same predicate.
-- Guarded so the migration also applies where the realtime schema is absent (local pgTAP stubs).
-- ---------------------------------------------------------------------------
do $realtime$
begin
  if to_regclass('realtime.messages') is not null then
    execute 'alter table realtime.messages enable row level security';
    execute $policy$
      create policy chat_private_channel_participants on realtime.messages
        for select to authenticated
        using (
          exists (
            select 1
              from public.chat_conversations as c
             where 'chat:' || c.id::text = (select realtime.topic())
               and private.chat_access_allowed((select auth.uid()), c.id)
          )
        )
    $policy$;
  end if;
end
$realtime$;

create function private.broadcast_chat_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    execute 'select realtime.send($1, $2, $3, true)'
      using jsonb_build_object('conversationId', new.conversation_id, 'messageId', new.id),
            'message',
            'chat:' || new.conversation_id::text;
  end if;
  return new;
end;
$$;
revoke all on function private.broadcast_chat_message() from public, anon, authenticated, service_role;
create trigger chat_messages_broadcast after insert on public.chat_messages
  for each row execute function private.broadcast_chat_message();

-- ---------------------------------------------------------------------------
-- RPCs. Identity is always auth.uid(); no actor parameter is accepted.
-- ---------------------------------------------------------------------------
create function public.chat_open_conversation(p_peer_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_low uuid;
  v_high uuid;
  v_request_id uuid;
  v_conversation_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_peer_user_id is null or p_peer_user_id = v_user_id then
    raise exception 'Choose another community member.' using errcode = '22023';
  end if;

  v_low := least(v_user_id, p_peer_user_id);
  v_high := greatest(v_user_id, p_peer_user_id);

  select r.request_id
    into v_request_id
    from public.community_connection_requests as r
   where r.status = 'accepted'
     and r.requester_user_id in (v_user_id, p_peer_user_id)
     and r.recipient_user_id in (v_user_id, p_peer_user_id)
   limit 1;

  if v_request_id is null then
    raise exception 'Messaging is available only with accepted community connections.' using errcode = '42501';
  end if;

  insert into public.chat_conversations (user_low, user_high, connection_request_id)
  values (v_low, v_high, v_request_id)
  on conflict (user_low, user_high) do update set user_low = excluded.user_low
  returning id into v_conversation_id;

  insert into public.chat_conversation_members (conversation_id, user_id)
  values (v_conversation_id, v_low), (v_conversation_id, v_high)
  on conflict (conversation_id, user_id) do nothing;

  if not private.chat_access_allowed(v_user_id, v_conversation_id) then
    raise exception 'Messaging is not available for this conversation.' using errcode = '42501';
  end if;

  return jsonb_build_object('conversationId', v_conversation_id);
end;
$$;

create function public.chat_list_conversations()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(item order by item ->> 'updatedAt' desc, item ->> 'conversationId' desc)
      from (
        select jsonb_build_object(
                 'conversationId', c.id,
                 'peerUserId', peer.user_id,
                 'displayName', peer.display_name,
                 'campusLabel', coalesce(campus.label, 'Open community'),
                 'latestMessagePreview', left(latest.body, 80),
                 'updatedAt', coalesce(c.last_message_at, c.created_at),
                 'hasUnread', coalesce(latest.sender_user_id <> v_user_id
                                       and (me.last_read_at is null or latest.created_at > me.last_read_at), false)
               ) as item
          from public.chat_conversations as c
          join public.chat_conversation_members as me
            on me.conversation_id = c.id and me.user_id = v_user_id
          join public.profiles as peer
            on peer.user_id = case when c.user_low = v_user_id then c.user_high else c.user_low end
          left join public.campuses as campus
            on campus.slug = coalesce(peer.campus_slug, 'open-community')
          left join lateral (
            select m.body, m.sender_user_id, m.created_at
              from public.chat_messages as m
             where m.conversation_id = c.id
             order by m.created_at desc, m.id desc
             limit 1
          ) as latest on true
         where private.chat_access_allowed(v_user_id, c.id)
         order by coalesce(c.last_message_at, c.created_at) desc, c.id desc
         limit 50
      ) as listed
  ), '[]'::jsonb);
end;
$$;

create function public.chat_get_messages(
  p_conversation_id uuid,
  p_before_created_at timestamptz default null,
  p_before_id uuid default null,
  p_limit integer default 30
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 50);
  v_items jsonb;
  v_has_more boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if (p_before_created_at is null) <> (p_before_id is null) then
    raise exception 'Invalid history cursor.' using errcode = '22023';
  end if;
  if not private.chat_access_allowed(v_user_id, p_conversation_id) then
    raise exception 'Conversation not available.' using errcode = '42501';
  end if;

  with page as (
    select m.id, m.conversation_id, m.sender_user_id, m.body, m.created_at
      from public.chat_messages as m
     where m.conversation_id = p_conversation_id
       and (p_before_created_at is null
            or (m.created_at, m.id) < (p_before_created_at, p_before_id))
     order by m.created_at desc, m.id desc
     limit v_limit + 1
  ), ordered as (
    select * from page order by created_at desc, id desc limit v_limit
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', o.id,
           'conversationId', o.conversation_id,
           'senderUserId', o.sender_user_id,
           'body', o.body,
           'createdAt', o.created_at
         ) order by o.created_at asc, o.id asc), '[]'::jsonb),
         (select count(*) > v_limit from page)
    into v_items, v_has_more
    from ordered as o;

  return jsonb_build_object(
    'items', v_items,
    'hasMore', coalesce(v_has_more, false),
    'nextCursor', case when coalesce(v_has_more, false) and jsonb_array_length(v_items) > 0 then
      jsonb_build_object('createdAt', v_items -> 0 ->> 'createdAt', 'id', v_items -> 0 ->> 'id')
    end
  );
end;
$$;

create function public.chat_send_message(
  p_conversation_id uuid,
  p_body text,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_body text;
  v_message public.chat_messages%rowtype;
  v_recent integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null then
    raise exception 'A message key is required.' using errcode = '22023';
  end if;
  if not private.chat_access_allowed(v_user_id, p_conversation_id) then
    raise exception 'Conversation not available.' using errcode = '42501';
  end if;

  select m.* into v_message
    from public.chat_messages as m
   where m.sender_user_id = v_user_id and m.idempotency_key = p_idempotency_key;
  if found then
    if v_message.conversation_id <> p_conversation_id then
      raise exception 'Message key already used.' using errcode = '22023';
    end if;
    return jsonb_build_object('idempotent', true, 'message', jsonb_build_object(
      'id', v_message.id, 'conversationId', v_message.conversation_id,
      'senderUserId', v_message.sender_user_id, 'body', v_message.body, 'createdAt', v_message.created_at));
  end if;

  v_body := btrim(coalesce(p_body, ''));
  if char_length(v_body) not between 1 and 500 or v_body ~ '[[:cntrl:]]' then
    raise exception 'Messages must be 1–500 characters of plain text.' using errcode = '22023';
  end if;

  select count(*) into v_recent
    from public.chat_messages as m
   where m.sender_user_id = v_user_id
     and m.created_at > clock_timestamp() - interval '1 minute';
  if v_recent >= 20 then
    raise exception 'You are sending messages too quickly. Wait a moment and try again.' using errcode = '53400';
  end if;

  insert into public.chat_messages (conversation_id, sender_user_id, body, idempotency_key)
  values (p_conversation_id, v_user_id, v_body, p_idempotency_key)
  returning * into v_message;

  update public.chat_conversations
     set last_message_at = v_message.created_at
   where id = p_conversation_id;

  update public.chat_conversation_members
     set last_read_at = v_message.created_at
   where conversation_id = p_conversation_id and user_id = v_user_id;

  return jsonb_build_object('idempotent', false, 'message', jsonb_build_object(
    'id', v_message.id, 'conversationId', v_message.conversation_id,
    'senderUserId', v_message.sender_user_id, 'body', v_message.body, 'createdAt', v_message.created_at));
end;
$$;

create function public.chat_mark_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if not private.chat_access_allowed(v_user_id, p_conversation_id) then
    raise exception 'Conversation not available.' using errcode = '42501';
  end if;
  update public.chat_conversation_members
     set last_read_at = clock_timestamp()
   where conversation_id = p_conversation_id and user_id = v_user_id;
end;
$$;

revoke all on function public.chat_open_conversation(uuid), public.chat_list_conversations(),
  public.chat_get_messages(uuid, timestamptz, uuid, integer), public.chat_send_message(uuid, text, uuid),
  public.chat_mark_read(uuid) from public, anon, service_role;
grant execute on function public.chat_open_conversation(uuid), public.chat_list_conversations(),
  public.chat_get_messages(uuid, timestamptz, uuid, integer), public.chat_send_message(uuid, text, uuid),
  public.chat_mark_read(uuid) to authenticated;

commit;
