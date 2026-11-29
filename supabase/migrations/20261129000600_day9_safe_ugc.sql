-- Day 9: minimum safe, text-only UGC storage and authenticated campus-feed RPCs.
-- With no staffed moderation workflow, every user-created post/poll starts pending.
-- No client-facing path can approve content. Uploads, media, comments, story replies,
-- public free-text replies, and automated/paid moderation are deliberately absent.

begin;

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null references public.profiles (user_id) on delete cascade,
  campus_slug text not null references public.campuses (slug),
  post_kind text not null check (post_kind in ('text', 'poll')),
  body text not null check (
    body = btrim(body)
    and char_length(body) between 1 and 1000
    and octet_length(body) <= 4000
    and pg_catalog.translate(body, E'\n\t', '') !~ '[[:cntrl:]]'
  ),
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'approved', 'rejected', 'removed')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  moderated_at timestamptz,
  constraint community_posts_moderation_timestamp_consistency check (
    (moderation_state = 'pending' and moderated_at is null)
    or (moderation_state <> 'pending' and moderated_at is not null)
  )
);

create index community_posts_approved_feed_idx
  on public.community_posts (campus_slug, created_at desc, id desc)
  where moderation_state = 'approved';
create index community_posts_author_idx
  on public.community_posts (author_user_id, created_at desc, id desc);

create table public.community_poll_options (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  position smallint not null check (position between 1 and 6),
  option_text text not null check (
    option_text = btrim(option_text)
    and char_length(option_text) between 1 and 80
    and octet_length(option_text) <= 320
  ),
  created_at timestamptz not null default clock_timestamp(),
  unique (post_id, position),
  unique (post_id, id)
);

create table public.community_post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  actor_user_id uuid not null references public.profiles (user_id) on delete cascade,
  reaction_type text not null check (reaction_type in ('support', 'helpful', 'celebrate')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  unique (post_id, actor_user_id)
);
create index community_post_reactions_post_idx on public.community_post_reactions (post_id);

create table public.community_poll_votes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null,
  option_id uuid not null,
  voter_user_id uuid not null references public.profiles (user_id) on delete cascade,
  idempotency_key uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  constraint community_poll_votes_option_belongs_to_post_fk
    foreign key (post_id, option_id)
    references public.community_poll_options (post_id, id)
    on delete cascade,
  unique (post_id, voter_user_id),
  unique (voter_user_id, idempotency_key)
);
create index community_poll_votes_option_idx on public.community_poll_votes (option_id);

-- One server-side replay ledger shared by all write operations. The digest is only an
-- equality check for a caller's idempotency key; it is not an authentication secret.
create table public.community_ugc_idempotency (
  actor_user_id uuid not null references public.profiles (user_id) on delete cascade,
  idempotency_key uuid not null,
  operation text not null check (operation in ('create_post', 'create_poll', 'react', 'vote')),
  request_digest text not null check (request_digest ~ '^[0-9a-f]{64}$'),
  resource_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (actor_user_id, idempotency_key)
);

alter table public.community_posts enable row level security;
alter table public.community_posts force row level security;
alter table public.community_poll_options enable row level security;
alter table public.community_poll_options force row level security;
alter table public.community_post_reactions enable row level security;
alter table public.community_post_reactions force row level security;
alter table public.community_poll_votes enable row level security;
alter table public.community_poll_votes force row level security;
alter table public.community_ugc_idempotency enable row level security;
alter table public.community_ugc_idempotency force row level security;

revoke all on table public.community_posts,
  public.community_poll_options,
  public.community_post_reactions,
  public.community_poll_votes,
  public.community_ugc_idempotency
  from public, anon, authenticated, service_role;

grant select on table public.community_posts,
  public.community_poll_options,
  public.community_post_reactions,
  public.community_poll_votes
  to authenticated;

-- Authors can inspect their own submissions (including pending/rejected/removed),
-- but non-authors use the approved-only feed RPC and cannot scan the base table.
create policy community_posts_author_read
  on public.community_posts for select to authenticated
  using ((select auth.uid()) = author_user_id);

create policy community_poll_options_author_read
  on public.community_poll_options for select to authenticated
  using (
    exists (
      select 1
        from public.community_posts as parent
       where parent.id = community_poll_options.post_id
         and parent.author_user_id = (select auth.uid())
    )
  );

create policy community_post_reactions_actor_read
  on public.community_post_reactions for select to authenticated
  using ((select auth.uid()) = actor_user_id);

create policy community_poll_votes_voter_read
  on public.community_poll_votes for select to authenticated
  using ((select auth.uid()) = voter_user_id);

-- No policy or client grant is defined for the idempotency ledger.

create function public.ugc_private_actor_campus()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select profile.campus_slug
    into v_campus_slug
    from public.profiles as profile
   where profile.user_id = v_user_id
     and profile.account_status = 'active'
     and profile.consent_state = 'accepted'
     and profile.onboarding_completed_at is not null
     and profile.campus_slug is not null;

  if not found then
    raise exception 'UGC is not available for this account.' using errcode = '42501';
  end if;

  return v_campus_slug;
end;
$function$;

revoke all on function public.ugc_private_actor_campus() from public, anon, authenticated;

create function public.create_community_post(
  p_body text,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_body text;
  v_digest text;
  v_existing_operation text;
  v_existing_digest text;
  v_existing_resource_id uuid;
  v_post_id uuid;
  v_created_at timestamptz;
  v_moderation_state text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required.' using errcode = '22023';
  end if;

  v_campus_slug := public.ugc_private_actor_campus();
  v_body := btrim(coalesce(p_body, ''));
  if char_length(v_body) not between 1 and 1000
    or octet_length(v_body) > 4000
    or pg_catalog.translate(v_body, E'\n\t', '') ~ '[[:cntrl:]]' then
    raise exception 'Post text must be 1–1000 characters.' using errcode = '22023';
  end if;

  v_digest := pg_catalog.encode(
    pg_catalog.sha256(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'operation', 'create_post',
          'campus', v_campus_slug,
          'body', v_body
        )::text,
        'UTF8'
      )
    ),
    'hex'
  );

  -- Serialize retries using the same actor/key. Hash collisions only serialize unrelated requests.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_idempotency_key::text, 9062026)
  );

  select ledger.operation, ledger.request_digest, ledger.resource_id
    into v_existing_operation, v_existing_digest, v_existing_resource_id
    from public.community_ugc_idempotency as ledger
   where ledger.actor_user_id = v_user_id
     and ledger.idempotency_key = p_idempotency_key;
  if found then
    if v_existing_operation <> 'create_post' or v_existing_digest <> v_digest then
      raise exception 'Idempotency key was already used for a different request.' using errcode = '23505';
    end if;
    select post.created_at, post.moderation_state
      into v_created_at, v_moderation_state
      from public.community_posts as post
     where post.id = v_existing_resource_id
       and post.author_user_id = v_user_id;
    if not found then
      raise exception 'The previous request result is no longer available.' using errcode = 'P0002';
    end if;
    return pg_catalog.jsonb_build_object(
      'postId', v_existing_resource_id,
      'moderationState', v_moderation_state,
      'createdAt', v_created_at,
      'idempotent', true
    );
  end if;

  insert into public.community_posts (author_user_id, campus_slug, post_kind, body)
  values (v_user_id, v_campus_slug, 'text', v_body)
  returning id, created_at, moderation_state
       into v_post_id, v_created_at, v_moderation_state;

  insert into public.community_ugc_idempotency (
    actor_user_id, idempotency_key, operation, request_digest, resource_id
  ) values (
    v_user_id, p_idempotency_key, 'create_post', v_digest, v_post_id
  );

  return pg_catalog.jsonb_build_object(
    'postId', v_post_id,
    'moderationState', v_moderation_state,
    'createdAt', v_created_at,
    'idempotent', false
  );
end;
$function$;

create function public.create_community_poll(
  p_prompt text,
  p_options text[],
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_prompt text;
  v_options text[];
  v_option_count integer;
  v_digest text;
  v_existing_operation text;
  v_existing_digest text;
  v_existing_resource_id uuid;
  v_post_id uuid;
  v_created_at timestamptz;
  v_moderation_state text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required.' using errcode = '22023';
  end if;

  v_campus_slug := public.ugc_private_actor_campus();
  v_prompt := btrim(coalesce(p_prompt, ''));
  if char_length(v_prompt) not between 1 and 500
    or octet_length(v_prompt) > 2000
    or pg_catalog.translate(v_prompt, E'\n\t', '') ~ '[[:cntrl:]]' then
    raise exception 'Poll prompt must be 1–500 characters.' using errcode = '22023';
  end if;
  if p_options is null or pg_catalog.array_ndims(p_options) is distinct from 1
    or pg_catalog.cardinality(p_options) not between 2 and 6 then
    raise exception 'A poll must have between 2 and 6 options.' using errcode = '22023';
  end if;
  if exists (
    select 1
      from pg_catalog.unnest(p_options) as supplied(option_text)
     where supplied.option_text is null
        or pg_catalog.char_length(pg_catalog.btrim(supplied.option_text)) not between 1 and 80
        or pg_catalog.octet_length(pg_catalog.btrim(supplied.option_text)) > 320
        or pg_catalog.btrim(supplied.option_text) ~ '[[:cntrl:]]'
  ) then
    raise exception 'Each poll option must be 1–80 characters of plain text.' using errcode = '22023';
  end if;

  select pg_catalog.array_agg(pg_catalog.btrim(supplied.option_text) order by supplied.ordinality)
    into v_options
    from pg_catalog.unnest(p_options) with ordinality as supplied(option_text, ordinality);
  select pg_catalog.count(*)::integer
    into v_option_count
    from (select pg_catalog.lower(option_text) from pg_catalog.unnest(v_options) as supplied(option_text) group by 1) as distinct_options;
  if v_option_count <> pg_catalog.cardinality(v_options) then
    raise exception 'Poll options must be unique.' using errcode = '22023';
  end if;

  v_digest := pg_catalog.encode(
    pg_catalog.sha256(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'operation', 'create_poll',
          'campus', v_campus_slug,
          'prompt', v_prompt,
          'options', pg_catalog.to_jsonb(v_options)
        )::text,
        'UTF8'
      )
    ),
    'hex'
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_idempotency_key::text, 9062026)
  );

  select ledger.operation, ledger.request_digest, ledger.resource_id
    into v_existing_operation, v_existing_digest, v_existing_resource_id
    from public.community_ugc_idempotency as ledger
   where ledger.actor_user_id = v_user_id
     and ledger.idempotency_key = p_idempotency_key;
  if found then
    if v_existing_operation <> 'create_poll' or v_existing_digest <> v_digest then
      raise exception 'Idempotency key was already used for a different request.' using errcode = '23505';
    end if;
    select post.created_at, post.moderation_state
      into v_created_at, v_moderation_state
      from public.community_posts as post
     where post.id = v_existing_resource_id
       and post.author_user_id = v_user_id
       and post.post_kind = 'poll';
    if not found then
      raise exception 'The previous request result is no longer available.' using errcode = 'P0002';
    end if;
    return pg_catalog.jsonb_build_object(
      'postId', v_existing_resource_id,
      'moderationState', v_moderation_state,
      'createdAt', v_created_at,
      'idempotent', true
    );
  end if;

  insert into public.community_posts (author_user_id, campus_slug, post_kind, body)
  values (v_user_id, v_campus_slug, 'poll', v_prompt)
  returning id, created_at, moderation_state
       into v_post_id, v_created_at, v_moderation_state;

  insert into public.community_poll_options (post_id, position, option_text)
  select v_post_id, supplied.ordinality::smallint, supplied.option_text
    from pg_catalog.unnest(v_options) with ordinality as supplied(option_text, ordinality);

  insert into public.community_ugc_idempotency (
    actor_user_id, idempotency_key, operation, request_digest, resource_id
  ) values (
    v_user_id, p_idempotency_key, 'create_poll', v_digest, v_post_id
  );

  return pg_catalog.jsonb_build_object(
    'postId', v_post_id,
    'moderationState', v_moderation_state,
    'createdAt', v_created_at,
    'idempotent', false
  );
end;
$function$;

create function public.react_to_community_post(
  p_post_id uuid,
  p_reaction_type text,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_digest text;
  v_existing_operation text;
  v_existing_digest text;
  v_existing_resource_id uuid;
  v_reaction_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required.' using errcode = '22023';
  end if;
  if p_post_id is null or p_reaction_type is null
    or p_reaction_type not in ('support', 'helpful', 'celebrate') then
    raise exception 'Choose a supported reaction for an available post.' using errcode = '22023';
  end if;

  v_campus_slug := public.ugc_private_actor_campus();
  v_digest := pg_catalog.encode(
    pg_catalog.sha256(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'operation', 'react',
          'postId', p_post_id,
          'reactionType', p_reaction_type
        )::text,
        'UTF8'
      )
    ),
    'hex'
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_idempotency_key::text, 9062026)
  );

  select ledger.operation, ledger.request_digest, ledger.resource_id
    into v_existing_operation, v_existing_digest, v_existing_resource_id
    from public.community_ugc_idempotency as ledger
   where ledger.actor_user_id = v_user_id
     and ledger.idempotency_key = p_idempotency_key;
  if found then
    if v_existing_operation <> 'react' or v_existing_digest <> v_digest then
      raise exception 'Idempotency key was already used for a different request.' using errcode = '23505';
    end if;
    return pg_catalog.jsonb_build_object('reactionId', v_existing_resource_id, 'idempotent', true);
  end if;

  if not exists (
    select 1
      from public.community_posts as post
      join public.profiles as author
        on author.user_id = post.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
       and author.onboarding_completed_at is not null
       and author.campus_slug = post.campus_slug
     where post.id = p_post_id
       and post.post_kind in ('text', 'poll')
       and post.moderation_state = 'approved'
       and post.campus_slug = v_campus_slug
  ) then
    raise exception 'Post is not available for this action.' using errcode = '42501';
  end if;

  insert into public.community_post_reactions (post_id, actor_user_id, reaction_type)
  values (p_post_id, v_user_id, p_reaction_type)
  on conflict (post_id, actor_user_id)
  do update set reaction_type = excluded.reaction_type, updated_at = clock_timestamp()
  returning id into v_reaction_id;

  insert into public.community_ugc_idempotency (
    actor_user_id, idempotency_key, operation, request_digest, resource_id
  ) values (
    v_user_id, p_idempotency_key, 'react', v_digest, v_reaction_id
  );

  return pg_catalog.jsonb_build_object('reactionId', v_reaction_id, 'idempotent', false);
end;
$function$;

create function public.vote_in_community_poll(
  p_post_id uuid,
  p_option_id uuid,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_digest text;
  v_existing_operation text;
  v_existing_digest text;
  v_existing_resource_id uuid;
  v_vote_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required.' using errcode = '22023';
  end if;
  if p_post_id is null or p_option_id is null then
    raise exception 'A post and poll option are required.' using errcode = '22023';
  end if;

  v_campus_slug := public.ugc_private_actor_campus();
  v_digest := pg_catalog.encode(
    pg_catalog.sha256(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'operation', 'vote',
          'postId', p_post_id,
          'optionId', p_option_id
        )::text,
        'UTF8'
      )
    ),
    'hex'
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_idempotency_key::text, 9062026)
  );

  select ledger.operation, ledger.request_digest, ledger.resource_id
    into v_existing_operation, v_existing_digest, v_existing_resource_id
    from public.community_ugc_idempotency as ledger
   where ledger.actor_user_id = v_user_id
     and ledger.idempotency_key = p_idempotency_key;
  if found then
    if v_existing_operation <> 'vote' or v_existing_digest <> v_digest then
      raise exception 'Idempotency key was already used for a different request.' using errcode = '23505';
    end if;
    return pg_catalog.jsonb_build_object('voteId', v_existing_resource_id, 'idempotent', true);
  end if;

  if not exists (
    select 1
      from public.community_posts as post
      join public.profiles as author
        on author.user_id = post.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
       and author.onboarding_completed_at is not null
       and author.campus_slug = post.campus_slug
      join public.community_poll_options as option_row
        on option_row.post_id = post.id
       and option_row.id = p_option_id
     where post.id = p_post_id
       and post.post_kind = 'poll'
       and post.moderation_state = 'approved'
       and post.campus_slug = v_campus_slug
  ) then
    raise exception 'Poll is not available for this vote.' using errcode = '42501';
  end if;

  insert into public.community_poll_votes (
    post_id, option_id, voter_user_id, idempotency_key
  ) values (
    p_post_id, p_option_id, v_user_id, p_idempotency_key
  )
  returning id into v_vote_id;

  insert into public.community_ugc_idempotency (
    actor_user_id, idempotency_key, operation, request_digest, resource_id
  ) values (
    v_user_id, p_idempotency_key, 'vote', v_digest, v_vote_id
  );

  return pg_catalog.jsonb_build_object('voteId', v_vote_id, 'idempotent', false);
exception
  when unique_violation then
    raise exception 'A vote already exists for this poll, or the idempotency key was reused.' using errcode = '23505';
end;
$function$;

create function public.get_campus_feed(
  p_cursor text default null,
  p_page_size integer default 20
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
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

  -- The viewer's campus is derived from auth.uid(); no client-supplied campus can widen access.
  -- Pending/rejected/removed rows and inactive/wrong-campus authors are filtered before paging.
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

  return pg_catalog.jsonb_build_object(
    'items', coalesce(v_items, '[]'::jsonb),
    'nextCursor', v_next_cursor
  );
end;
$function$;

create function public.moderate_community_post(
  p_post_id uuid,
  p_moderation_state text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_previous_state text;
begin
  -- The service-role key is server-only. No client or moderator UI is provisioned in this slice.
  if auth.role() is distinct from 'service_role' then
    raise exception 'Authorized moderation service required.' using errcode = '42501';
  end if;
  if p_post_id is null or p_moderation_state is null
    or p_moderation_state not in ('approved', 'rejected', 'removed') then
    raise exception 'Unsupported moderation transition.' using errcode = '22023';
  end if;

  select post.moderation_state
    into v_previous_state
    from public.community_posts as post
   where post.id = p_post_id
   for update;
  if not found then
    raise exception 'Post not found.' using errcode = 'P0002';
  end if;
  if not (
    (v_previous_state = 'pending' and p_moderation_state in ('approved', 'rejected', 'removed'))
    or (v_previous_state = 'approved' and p_moderation_state = 'removed')
  ) then
    raise exception 'Unsupported moderation transition.' using errcode = '22023';
  end if;

  update public.community_posts
     set moderation_state = p_moderation_state,
         moderated_at = clock_timestamp(),
         updated_at = clock_timestamp()
   where id = p_post_id;
end;
$function$;

revoke all on function public.create_community_post(text, uuid) from public, anon, authenticated;
revoke all on function public.create_community_poll(text, text[], uuid) from public, anon, authenticated;
revoke all on function public.react_to_community_post(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.vote_in_community_poll(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.get_campus_feed(text, integer) from public, anon, authenticated;
revoke all on function public.moderate_community_post(uuid, text) from public, anon, authenticated;

grant execute on function public.create_community_post(text, uuid) to authenticated;
grant execute on function public.create_community_poll(text, text[], uuid) to authenticated;
grant execute on function public.react_to_community_post(uuid, text, uuid) to authenticated;
grant execute on function public.vote_in_community_poll(uuid, uuid, uuid) to authenticated;
grant execute on function public.get_campus_feed(text, integer) to authenticated;
grant execute on function public.moderate_community_post(uuid, text) to service_role;

comment on table public.community_posts is
  'Minimal text/poll UGC. Client-created rows begin pending; only approved rows enter the authenticated same-campus feed RPC.';
comment on table public.community_ugc_idempotency is
  'Private actor-scoped replay ledger for UGC write RPCs; no expiry is configured so delayed retries cannot recreate posts.';
comment on function public.get_campus_feed(text, integer) is
  'Returns an allow-listed keyset page of approved text/poll content for auth.uid() campus only; no author/profile identity or vote/reaction counts.';
comment on function public.moderate_community_post(uuid, text) is
  'Service-role-only manual moderation transition. No staffed review workflow is provisioned; new UGC remains pending by default.';

commit;
