-- Forward-only. Option A: users who finish onboarding without a campus share one 'open-community'
-- scope. The scope is a real campuses row (needed for foreign keys) hidden from the campus catalogue.
-- Campus-dependent helpers and RPCs map a NULL profile campus to that scope instead of failing closed.
-- Users still choose only the three listed campuses; onboarding and profile updates are unchanged.
begin;
alter table public.campuses drop constraint campuses_slug_check;
alter table public.campuses add constraint campuses_slug_check check (slug in ('bweyogerere', 'namugongo', 'lugazi', 'open-community'));
alter table public.campuses add column is_selectable boolean not null default true;
insert into public.campuses (slug, label, code, is_active, is_selectable)
values ('open-community', 'Open community', null, true, false) on conflict (slug) do nothing;
drop policy campuses_read_only_catalog on public.campuses;
create policy campuses_read_only_catalog on public.campuses for select to anon, authenticated using (is_selectable);

CREATE OR REPLACE FUNCTION public.accept_community_connection(p_request_id uuid, p_idempotency_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION public.create_community_poll(p_prompt text, p_options text[], p_idempotency_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION public.create_community_post(p_body text, p_idempotency_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION public.discover_community(p_campus text DEFAULT NULL::text, p_interest text DEFAULT NULL::text, p_cursor text DEFAULT NULL::text, p_page_size integer DEFAULT 20)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_cursor_payload jsonb;
  v_cursor_title text;
  v_cursor_id text;
  v_items jsonb;
  v_has_more boolean := false;
  v_last_title text;
  v_last_id text;
  v_next_cursor text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if not exists (
    select 1
      from public.profiles as viewer
     where viewer.user_id = v_user_id
       and viewer.account_status = 'active'
  ) then
    raise exception 'Discovery is not available for this account.' using errcode = '42501';
  end if;

  if p_campus is not null and p_campus not in ('bweyogerere', 'namugongo', 'lugazi') then
    raise exception 'Unsupported campus filter.' using errcode = '22023';
  end if;
  if p_interest is not null and p_interest not in (
    'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games'
  ) then
    raise exception 'Unsupported interest filter.' using errcode = '22023';
  end if;
  if p_page_size is null or p_page_size < 1 or p_page_size > 50 then
    raise exception 'Page size must be between 1 and 50.' using errcode = '22023';
  end if;

  if p_cursor is not null then
    if pg_catalog.length(p_cursor) = 0
      or pg_catalog.length(p_cursor) > 2048
      or p_cursor !~ '^[A-Za-z0-9_-]+$' then
      raise exception 'Invalid discovery cursor.' using errcode = '22023';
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
    exception when others then
      raise exception 'Invalid discovery cursor.' using errcode = '22023';
    end;

    if pg_catalog.jsonb_typeof(v_cursor_payload) is distinct from 'object'
      or v_cursor_payload ->> 'v' is distinct from '1'
      or v_cursor_payload ->> 'campus' is distinct from p_campus
      or v_cursor_payload ->> 'interest' is distinct from p_interest
      or pg_catalog.jsonb_typeof(v_cursor_payload -> 'titleKey') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_cursor_payload -> 'id') is distinct from 'string' then
      raise exception 'Invalid discovery cursor for the selected filters.' using errcode = '22023';
    end if;

    v_cursor_title := v_cursor_payload ->> 'titleKey';
    v_cursor_id := v_cursor_payload ->> 'id';
    if v_cursor_title is null or v_cursor_title = '' or v_cursor_id is null or v_cursor_id = '' then
      raise exception 'Invalid discovery cursor.' using errcode = '22023';
    end if;
  end if;

  -- Every exclusion is applied here, before the stable order/keyset page is formed.
  with candidates as (
    select
      group_row.id,
      group_row.title,
      group_row.summary,
      group_row.campus_slug,
      group_row.interest_slugs,
      pg_catalog.lower(pg_catalog.btrim(group_row.title)) as title_key
    from public.interest_groups as group_row
    where group_row.moderation_status = 'approved'
      and (p_campus is null or group_row.campus_slug = p_campus)
      and (p_interest is null or p_interest = any (group_row.interest_slugs))
      and (
        group_row.created_by_user_id is null
        or exists (
          select 1
            from public.profiles as author
           where author.user_id = group_row.created_by_user_id
             and author.account_status = 'active'
             and author.profile_visibility = 'campus'
             and coalesce(author.campus_slug, 'open-community') = group_row.campus_slug
        )
      )
      and (
        group_row.created_by_user_id is null
        or not exists (
          select 1
            from public.user_blocks as block_row
           where (block_row.blocker_user_id = v_user_id and block_row.blocked_user_id = group_row.created_by_user_id)
              or (block_row.blocker_user_id = group_row.created_by_user_id and block_row.blocked_user_id = v_user_id)
        )
      )
      and (
        v_cursor_title is null
        or (pg_catalog.lower(pg_catalog.btrim(group_row.title)) collate "C", group_row.id collate "C")
          > (v_cursor_title collate "C", v_cursor_id collate "C")
      )
  ),
  page_plus_one as (
    select candidate.*
      from candidates as candidate
     order by candidate.title_key collate "C", candidate.id collate "C"
     limit p_page_size + 1
  ),
  visible_page as (
    select page_row.*
      from page_plus_one as page_row
     order by page_row.title_key collate "C", page_row.id collate "C"
     limit p_page_size
  )
  select
    coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', page_row.id,
          'kind', 'group',
          'campusSlug', page_row.campus_slug,
          'title', page_row.title,
          'summary', page_row.summary,
          'interestSlugs', page_row.interest_slugs
        ) order by page_row.title_key collate "C", page_row.id collate "C"
      ),
      '[]'::jsonb
    ),
    (select pg_catalog.count(*) > p_page_size from page_plus_one),
    (select page_row.title_key from visible_page as page_row order by page_row.title_key collate "C" desc, page_row.id collate "C" desc limit 1),
    (select page_row.id from visible_page as page_row order by page_row.title_key collate "C" desc, page_row.id collate "C" desc limit 1)
  into v_items, v_has_more, v_last_title, v_last_id
  from visible_page as page_row;

  if v_has_more and v_last_title is not null and v_last_id is not null then
    v_next_cursor := pg_catalog.rtrim(
      pg_catalog.translate(
        pg_catalog.replace(
          pg_catalog.encode(
            pg_catalog.convert_to(
              pg_catalog.jsonb_build_object(
                'v', 1,
                'campus', p_campus,
                'interest', p_interest,
                'titleKey', v_last_title,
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

CREATE OR REPLACE FUNCTION public.get_campus_feed(p_cursor text DEFAULT NULL::text, p_page_size integer DEFAULT 20)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
       and coalesce(author.campus_slug, 'open-community') = post.campus_slug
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

CREATE OR REPLACE FUNCTION public.get_my_community_connections()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
     and coalesce(peer.campus_slug, 'open-community') = v_campus_slug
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
     and coalesce(peer.campus_slug, 'open-community') = v_campus_slug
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
     and coalesce(peer.campus_slug, 'open-community') = v_campus_slug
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
         and coalesce(profile.campus_slug, 'open-community') = v_campus_slug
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

CREATE OR REPLACE FUNCTION private.block_safety_user(p_actor_user_id uuid, p_target_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION private.connection_eligible_campus(p_user_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_campus_slug text;
begin
  select coalesce(profile.campus_slug, 'open-community')
    into v_campus_slug
    from public.profiles as profile
   where profile.user_id = p_user_id
     and profile.account_status = 'active'
     and profile.consent_state = 'accepted'
     and profile.consent_version = 'chapchap-onboarding-notice-v1'
     and profile.onboarding_completed_at is not null
     and profile.display_name is not null
     and profile.profile_visibility = 'campus';

  if not found then
    raise exception 'Community connections are not available for this account.' using errcode = '42501';
  end if;

  return v_campus_slug;
end;
$function$;

CREATE OR REPLACE FUNCTION private.resolve_safety_target(p_actor_user_id uuid, p_target_type text, p_target_id text)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
       and coalesce(profile.campus_slug, 'open-community') = v_actor_campus;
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
       and coalesce(author.campus_slug, 'open-community') = post.campus_slug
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
             and coalesce(author.campus_slug, 'open-community') = v_target_campus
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

CREATE OR REPLACE FUNCTION private.safety_actor_campus(p_actor_user_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_campus_slug text;
begin
  if p_actor_user_id is null or auth.uid() is distinct from p_actor_user_id then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select coalesce(profile.campus_slug, 'open-community')
    into v_campus_slug
    from public.profiles as profile
   where profile.user_id = p_actor_user_id
     and profile.account_status = 'active'
     and profile.consent_state = 'accepted'
     and profile.consent_version = 'chapchap-onboarding-notice-v1'
     and profile.onboarding_completed_at is not null;

  if not found then
    raise exception 'Safety actions are not available for this account.' using errcode = '42501';
  end if;

  return v_campus_slug;
end;
$function$;

CREATE OR REPLACE FUNCTION public.react_to_community_post(p_post_id uuid, p_reaction_type text, p_idempotency_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
       and coalesce(author.campus_slug, 'open-community') = post.campus_slug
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

CREATE OR REPLACE FUNCTION public.request_community_connection(p_target_user_id uuid, p_idempotency_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION public.ugc_private_actor_campus()
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select coalesce(profile.campus_slug, 'open-community')
    into v_campus_slug
    from public.profiles as profile
   where profile.user_id = v_user_id
     and profile.account_status = 'active'
     and profile.consent_state = 'accepted'
     and profile.onboarding_completed_at is not null;

  if not found then
    raise exception 'UGC is not available for this account.' using errcode = '42501';
  end if;

  return v_campus_slug;
end;
$function$;

CREATE OR REPLACE FUNCTION public.unblock_safety_user(p_blocked_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION public.vote_in_community_poll(p_post_id uuid, p_option_id uuid, p_idempotency_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
       and coalesce(author.campus_slug, 'open-community') = post.campus_slug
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

commit;
