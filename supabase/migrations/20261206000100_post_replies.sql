-- Public replies on approved campus posts, including Daily Question threads (Pass 1 item 6).
-- Forward-only. Extends the shared rate-limit and idempotency ledgers, then adds the reply table,
-- an active-author guard, a block-aware keyset list, an idempotent create, owner delete and a
-- post_reply notification. Reply authors are shown as "Community member" to peers.
begin;

alter table private.safety_rate_events drop constraint safety_rate_events_operation_check;
alter table private.safety_rate_events add constraint safety_rate_events_operation_check
  check (operation in ('report', 'block', 'moderation', 'reply', 'upload'));

alter table public.community_ugc_idempotency drop constraint community_ugc_idempotency_operation_check;
alter table public.community_ugc_idempotency add constraint community_ugc_idempotency_operation_check
  check (operation in ('create_post', 'create_poll', 'react', 'vote', 'create_reply', 'create_photo_post'));

CREATE OR REPLACE FUNCTION private.enforce_safety_rate_limit(p_actor_user_id uuid, p_operation text, p_limit integer, p_window interval)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_recent_count integer;
begin
  if p_actor_user_id is null
    or p_operation is null or p_operation not in ('report', 'block', 'moderation', 'reply', 'upload')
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


create table public.community_post_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_user_id uuid not null references public.profiles (user_id) on delete cascade,
  body text not null check (
    body = btrim(body)
    and char_length(body) between 1 and 500
    and octet_length(body) <= 2000
    and pg_catalog.translate(body, E'\n\t', '') !~ '[[:cntrl:]]'
  ),
  moderation_state text not null default 'approved' check (moderation_state in ('approved', 'removed')),
  created_at timestamptz not null default clock_timestamp(),
  moderated_at timestamptz,
  constraint community_post_replies_moderation_consistency check (
    (moderation_state = 'approved' and moderated_at is null)
    or (moderation_state = 'removed' and moderated_at is not null)
  )
);
create index community_post_replies_thread_idx on public.community_post_replies (post_id, created_at desc, id desc);
create index community_post_replies_author_idx on public.community_post_replies (author_user_id);
alter table public.community_post_replies enable row level security;
alter table public.community_post_replies force row level security;
revoke all on public.community_post_replies from public, anon, authenticated, service_role;

-- Same visibility rule as the feed: approved post, active consented author on the same campus, no block either way.
create function private.post_visible_to(p_viewer uuid, p_post_id uuid, p_campus text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.community_posts as post
      join public.profiles as author
        on author.user_id = post.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
       and author.onboarding_completed_at is not null
       and coalesce(author.campus_slug, 'open-community') = post.campus_slug
     where post.id = p_post_id
       and post.moderation_state = 'approved'
       and post.campus_slug = p_campus
       and not exists (
         select 1 from public.user_blocks as block_row
          where (block_row.blocker_user_id = p_viewer and block_row.blocked_user_id = post.author_user_id)
             or (block_row.blocker_user_id = post.author_user_id and block_row.blocked_user_id = p_viewer)
       )
  );
$$;
revoke all on function private.post_visible_to(uuid, uuid, text) from public, anon, authenticated, service_role;

create function private.guard_reply_author_active() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  select account_status into v_status from public.profiles where user_id = new.author_user_id for update;
  if v_status is distinct from 'active' then
    raise exception 'UGC is not available for this account.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.guard_reply_author_active() from public, anon, authenticated, service_role;
create trigger community_post_replies_active_author before insert on public.community_post_replies
  for each row execute function private.guard_reply_author_active();

create function private.notify_post_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_post_author uuid;
begin
  select post.author_user_id into v_post_author from public.community_posts as post where post.id = new.post_id;
  if v_post_author is null or v_post_author = new.author_user_id then
    return new;
  end if;
  if exists (
    select 1 from public.user_blocks as block_row
     where (block_row.blocker_user_id = new.author_user_id and block_row.blocked_user_id = v_post_author)
        or (block_row.blocker_user_id = v_post_author and block_row.blocked_user_id = new.author_user_id)
  ) then
    return new;
  end if;
  insert into public.community_notifications (user_id, kind, title, body, target_route)
  values (v_post_author, 'post_reply', 'New reply to your post', 'Someone replied to a post you shared.', 'feed');
  return new;
end $$;
revoke all on function private.notify_post_reply() from public, anon, authenticated, service_role;
create trigger community_post_replies_notify after insert on public.community_post_replies
  for each row execute function private.notify_post_reply();

create function public.create_post_reply(p_post_id uuid, p_body text, p_idempotency_key uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_body text;
  v_digest text;
  v_existing_operation text;
  v_existing_digest text;
  v_existing_resource_id uuid;
  v_reply_id uuid;
  v_created_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required.' using errcode = '22023';
  end if;
  if p_post_id is null then
    raise exception 'Post is not available for this action.' using errcode = '42501';
  end if;

  v_campus_slug := public.ugc_private_actor_campus();
  v_body := btrim(coalesce(p_body, ''));
  if char_length(v_body) not between 1 and 500
    or octet_length(v_body) > 2000
    or pg_catalog.translate(v_body, E'\n\t', '') ~ '[[:cntrl:]]' then
    raise exception 'Replies must be 1–500 characters of plain text.' using errcode = '22023';
  end if;

  v_digest := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(
      pg_catalog.jsonb_build_object('operation', 'create_reply', 'postId', p_post_id, 'body', v_body)::text,
      'UTF8')),
    'hex');

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_idempotency_key::text, 9062026));

  select ledger.operation, ledger.request_digest, ledger.resource_id
    into v_existing_operation, v_existing_digest, v_existing_resource_id
    from public.community_ugc_idempotency as ledger
   where ledger.actor_user_id = v_user_id
     and ledger.idempotency_key = p_idempotency_key;
  if found then
    if v_existing_operation <> 'create_reply' or v_existing_digest <> v_digest then
      raise exception 'Idempotency key was already used for a different request.' using errcode = '23505';
    end if;
    select reply.created_at into v_created_at
      from public.community_post_replies as reply
     where reply.id = v_existing_resource_id and reply.author_user_id = v_user_id;
    if not found then
      raise exception 'The previous request result is no longer available.' using errcode = 'P0002';
    end if;
    return pg_catalog.jsonb_build_object('replyId', v_existing_resource_id, 'createdAt', v_created_at, 'idempotent', true);
  end if;

  if not private.post_visible_to(v_user_id, p_post_id, v_campus_slug) then
    raise exception 'Post is not available for this action.' using errcode = '42501';
  end if;

  perform private.enforce_safety_rate_limit(v_user_id, 'reply', 20, interval '1 hour');

  insert into public.community_post_replies (post_id, author_user_id, body)
  values (p_post_id, v_user_id, v_body)
  returning id, created_at into v_reply_id, v_created_at;

  insert into public.community_ugc_idempotency (actor_user_id, idempotency_key, operation, request_digest, resource_id)
  values (v_user_id, p_idempotency_key, 'create_reply', v_digest, v_reply_id);

  return pg_catalog.jsonb_build_object('replyId', v_reply_id, 'createdAt', v_created_at, 'idempotent', false);
end;
$$;

-- Keyset pages, newest first. Blocked and removed replies never appear.
create function public.list_post_replies(
  p_post_id uuid,
  p_before_created_at timestamptz default null,
  p_before_id uuid default null,
  p_limit integer default 20
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_items jsonb;
  v_has_more boolean := false;
  v_last_created timestamptz;
  v_last_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if (p_before_created_at is null) <> (p_before_id is null) then
    raise exception 'Invalid reply cursor.' using errcode = '22023';
  end if;
  v_campus_slug := public.ugc_private_actor_campus();
  if p_post_id is null or not private.post_visible_to(v_user_id, p_post_id, v_campus_slug) then
    raise exception 'Post is not available for this action.' using errcode = '42501';
  end if;

  with page_plus_one as (
    select reply.id, reply.body, reply.created_at, reply.author_user_id
      from public.community_post_replies as reply
      join public.profiles as author
        on author.user_id = reply.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
     where reply.post_id = p_post_id
       and reply.moderation_state = 'approved'
       and not exists (
         select 1 from public.user_blocks as block_row
          where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = reply.author_user_id)
             or (block_row.blocker_user_id = reply.author_user_id and block_row.blocked_user_id = v_user_id)
       )
       and (p_before_created_at is null or (reply.created_at, reply.id) < (p_before_created_at, p_before_id))
     order by reply.created_at desc, reply.id desc
     limit v_limit + 1
  ),
  numbered as (
    select page_row.*, row_number() over (order by page_row.created_at desc, page_row.id desc) as rn
      from page_plus_one as page_row
  )
  select coalesce(pg_catalog.jsonb_agg(
           pg_catalog.jsonb_build_object(
             'id', numbered.id,
             'body', numbered.body,
             'createdAt', numbered.created_at,
             'authorLabel', 'Community member',
             'isOwn', numbered.author_user_id = v_user_id
           ) order by numbered.created_at desc, numbered.id desc
         ) filter (where numbered.rn <= v_limit), '[]'::jsonb),
         count(*) > v_limit
    into v_items, v_has_more
    from numbered;

  if v_has_more then
    v_last_created := (v_items -> (pg_catalog.jsonb_array_length(v_items) - 1) ->> 'createdAt')::timestamptz;
    v_last_id := (v_items -> (pg_catalog.jsonb_array_length(v_items) - 1) ->> 'id')::uuid;
  end if;

  return pg_catalog.jsonb_build_object(
    'replies', v_items,
    'hasMore', coalesce(v_has_more, false),
    'nextCursor', case when coalesce(v_has_more, false)
      then pg_catalog.jsonb_build_object('createdAt', v_last_created, 'id', v_last_id)
      else null end
  );
end;
$$;

-- Owners may delete their own reply. Moderators use review_safety_report for others.
create function public.delete_my_post_reply(p_reply_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  delete from public.community_post_replies
   where id = p_reply_id and author_user_id = v_user_id;
  if not found then
    raise exception 'Reply is not available.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.create_post_reply(uuid, text, uuid) from public, anon, service_role;
revoke all on function public.list_post_replies(uuid, timestamptz, uuid, integer) from public, anon, service_role;
revoke all on function public.delete_my_post_reply(uuid) from public, anon, service_role;
grant execute on function public.create_post_reply(uuid, text, uuid) to authenticated;
grant execute on function public.list_post_replies(uuid, timestamptz, uuid, integer) to authenticated;
grant execute on function public.delete_my_post_reply(uuid) to authenticated;

commit;
