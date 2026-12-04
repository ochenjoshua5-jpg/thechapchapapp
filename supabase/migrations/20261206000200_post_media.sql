-- Photo posts in the post-media bucket (Pass 1 item 7). Forward-only.
-- Owner-prefixed storage paths ({user_id}/{key}.{ext}) match delete-my-account/storage.ts.
-- Objects are readable by their owner, and by campus peers only while the attached post is approved
-- and visible under the same block rules as the feed. MIME type and size come from storage metadata,
-- never from the client.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-media', 'post-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

alter table public.community_ugc_idempotency drop constraint community_ugc_idempotency_operation_check;
alter table public.community_ugc_idempotency add constraint community_ugc_idempotency_operation_check
  check (operation in ('create_post', 'create_poll', 'react', 'vote', 'create_reply', 'create_photo_post'));

create table public.community_post_media (
  post_id uuid primary key references public.community_posts (id) on delete cascade,
  owner_user_id uuid not null references public.profiles (user_id) on delete cascade,
  storage_path text not null unique check (
    storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
    and starts_with(storage_path, owner_user_id::text || '/')
  ),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_size integer not null check (byte_size between 1 and 5242880),
  created_at timestamptz not null default clock_timestamp()
);
alter table public.community_post_media enable row level security;
alter table public.community_post_media force row level security;
revoke all on public.community_post_media from public, anon, authenticated, service_role;

-- Owner upload, owner read, and owner cleanup of unattached uploads only.
create policy post_media_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_media_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'post-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_media_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'post-media'
         and (storage.foldername(name))[1] = (select auth.uid())::text
         and not exists (select 1 from public.community_post_media as media where media.storage_path = storage.objects.name));
-- Campus peers may read a photo only through an approved, visible post (same rules as the feed).
-- The check lives in the private schema (not exposed by PostgREST) so the campus helper stays internal.
create function private.can_read_post_media_object(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.community_post_media as media
     where media.storage_path = p_name
       and private.post_visible_to(auth.uid(), media.post_id, public.ugc_private_actor_campus())
  );
$$;
revoke all on function private.can_read_post_media_object(text) from public, anon, service_role;
grant execute on function private.can_read_post_media_object(text) to authenticated;

create policy post_media_visible_select on storage.objects for select to authenticated
  using (bucket_id = 'post-media' and private.can_read_post_media_object(storage.objects.name));

create function public.create_community_photo_post(p_body text, p_storage_path text, p_idempotency_key uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_campus_slug text;
  v_body text;
  v_mime text;
  v_size bigint;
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

  if p_storage_path is null
    or p_storage_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
    or not starts_with(p_storage_path, v_user_id::text || '/') then
    raise exception 'Photo upload is not valid.' using errcode = '22023';
  end if;

  v_digest := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to(
      pg_catalog.jsonb_build_object('operation', 'create_photo_post', 'campus', v_campus_slug,
                                    'body', v_body, 'path', p_storage_path)::text,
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
    if v_existing_operation <> 'create_photo_post' or v_existing_digest <> v_digest then
      raise exception 'Idempotency key was already used for a different request.' using errcode = '23505';
    end if;
    select post.created_at, post.moderation_state
      into v_created_at, v_moderation_state
      from public.community_posts as post
     where post.id = v_existing_resource_id and post.author_user_id = v_user_id;
    if not found then
      raise exception 'The previous request result is no longer available.' using errcode = 'P0002';
    end if;
    return pg_catalog.jsonb_build_object('postId', v_existing_resource_id, 'moderationState', v_moderation_state,
                                         'createdAt', v_created_at, 'idempotent', true);
  end if;

  -- Size and type are read from the stored object, so a client cannot attach a file it did not upload.
  select object.metadata ->> 'mimetype', (object.metadata ->> 'size')::bigint
    into v_mime, v_size
    from storage.objects as object
   where object.bucket_id = 'post-media'
     and object.name = p_storage_path
     and (storage.foldername(object.name))[1] = v_user_id::text;
  if not found then
    raise exception 'Photo upload could not be found. Upload it again.' using errcode = '22023';
  end if;
  if v_mime is null or v_mime not in ('image/jpeg', 'image/png', 'image/webp')
    or v_size is null or v_size < 1 or v_size > 5242880 then
    raise exception 'Photos must be JPEG, PNG or WebP up to 5 MB.' using errcode = '22023';
  end if;

  perform private.enforce_safety_rate_limit(v_user_id, 'upload', 10, interval '1 hour');

  insert into public.community_posts (author_user_id, campus_slug, post_kind, body)
  values (v_user_id, v_campus_slug, 'text', v_body)
  returning id, created_at, moderation_state
       into v_post_id, v_created_at, v_moderation_state;

  insert into public.community_post_media (post_id, owner_user_id, storage_path, mime_type, byte_size)
  values (v_post_id, v_user_id, p_storage_path, v_mime, v_size::integer);

  insert into public.community_ugc_idempotency (actor_user_id, idempotency_key, operation, request_digest, resource_id)
  values (v_user_id, p_idempotency_key, 'create_photo_post', v_digest, v_post_id);

  return pg_catalog.jsonb_build_object('postId', v_post_id, 'moderationState', v_moderation_state,
                                       'createdAt', v_created_at, 'idempotent', false);
end;
$$;

-- Returns the storage path only to viewers who can already see the post. Null when hidden or absent.
create function public.get_post_media_path(p_post_id uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_path text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if not private.post_visible_to(v_user_id, p_post_id, public.ugc_private_actor_campus()) then
    return null;
  end if;
  select media.storage_path into v_path from public.community_post_media as media where media.post_id = p_post_id;
  return v_path;
end;
$$;

revoke all on function public.create_community_photo_post(text, text, uuid) from public, anon, service_role;
revoke all on function public.get_post_media_path(uuid) from public, anon, service_role;
grant execute on function public.create_community_photo_post(text, text, uuid) to authenticated;
grant execute on function public.get_post_media_path(uuid) to authenticated;

-- Feed gains a boolean only. Paths and owner IDs never appear in the feed.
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
          'hasMedia', exists (select 1 from public.community_post_media as media_row where media_row.post_id = page_row.id),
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

commit;
