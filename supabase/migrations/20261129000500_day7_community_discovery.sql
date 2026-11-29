-- Day 7: privacy-first campus/group/interest discovery.
-- Discovery returns community group cards only; it does not return person cards or romantic actions.
-- The read RPC applies block, visibility, suspension, and moderation filters before ordering/paging.

begin;

alter table public.profiles
  add column account_status text not null default 'active',
  add constraint profiles_account_status_allowlist
    check (account_status in ('active', 'suspended'));

create table public.interest_groups (
  id text primary key check (id = btrim(id) and char_length(id) between 1 and 80),
  title text not null check (title = btrim(title) and char_length(title) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 280),
  campus_slug text not null references public.campuses (slug),
  interest_slugs text[] not null default '{}'::text[]
    check (
      cardinality(interest_slugs) <= 8
      and interest_slugs <@ array[
        'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games'
      ]::text[]
    ),
  created_by_user_id uuid references public.profiles (user_id) on delete cascade,
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'removed', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index interest_groups_discovery_order_idx
  on public.interest_groups (campus_slug, (lower(title) collate "C"), (id collate "C"))
  where moderation_status = 'approved';
create index interest_groups_interest_slugs_gin_idx
  on public.interest_groups using gin (interest_slugs);
create index interest_groups_creator_idx
  on public.interest_groups (created_by_user_id)
  where created_by_user_id is not null;

-- Membership is intentionally private: no public member list, presence, or group popularity counts.
create table public.group_memberships (
  group_id text not null references public.interest_groups (id) on delete cascade,
  member_user_id uuid not null references public.profiles (user_id) on delete cascade,
  membership_status text not null default 'active'
    check (membership_status in ('active', 'pending', 'left', 'removed')),
  created_at timestamptz not null default now(),
  primary key (group_id, member_user_id)
);
create index group_memberships_member_idx on public.group_memberships (member_user_id, group_id);

-- Blocks are self-managed, private to the blocker, and applied in both directions by discovery.
create table public.user_blocks (
  blocker_user_id uuid not null references public.profiles (user_id) on delete cascade,
  blocked_user_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_user_id, blocked_user_id),
  constraint user_blocks_not_self check (blocker_user_id <> blocked_user_id)
);

alter table public.interest_groups enable row level security;
alter table public.interest_groups force row level security;
alter table public.group_memberships enable row level security;
alter table public.group_memberships force row level security;
alter table public.user_blocks enable row level security;
alter table public.user_blocks force row level security;

revoke all on table public.interest_groups from public, anon, authenticated;
revoke all on table public.group_memberships from public, anon, authenticated;
revoke all on table public.user_blocks from public, anon, authenticated;
grant select on table public.group_memberships to authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;

create policy group_memberships_owner_can_read
  on public.group_memberships for select to authenticated
  using ((select auth.uid()) = member_user_id);
create policy user_blocks_owner_can_read
  on public.user_blocks for select to authenticated
  using ((select auth.uid()) = blocker_user_id);
create policy user_blocks_owner_can_insert
  on public.user_blocks for insert to authenticated
  with check (
    (select auth.uid()) = blocker_user_id
    and blocker_user_id <> blocked_user_id
  );
create policy user_blocks_owner_can_delete
  on public.user_blocks for delete to authenticated
  using ((select auth.uid()) = blocker_user_id);

-- These local synthetic groups use the same safe DTO as the offline fixture.
insert into public.interest_groups (
  id, title, summary, campus_slug, interest_slugs, moderation_status
) values
  ('bweyogerere-study-sprint', 'Study Sprint Circle', 'A friendly space for quiet study goals and sharing reading tips.', 'bweyogerere', array['study-skills', 'reading'], 'approved'),
  ('bweyogerere-weekend-football', 'Weekend Football', 'Talk formations, favorite teams, and the next friendly match.', 'bweyogerere', array['football'], 'approved'),
  ('namugongo-creative-corner', 'Creative Corner', 'Share small art ideas, playlists, and creative prompts.', 'namugongo', array['art', 'music'], 'approved'),
  ('namugongo-board-games', 'Board Game Break', 'Swap easy-to-learn game ideas for a relaxed break.', 'namugongo', array['board-games'], 'approved'),
  ('lugazi-green-steps', 'Green Steps Club', 'Collect simple ideas for caring for nearby shared spaces.', 'lugazi', array['environment', 'art'], 'approved'),
  ('lugazi-code-and-create', 'Code & Create', 'Beginner-friendly coding puzzles and project sketches.', 'lugazi', array['coding', 'study-skills'], 'approved')
on conflict (id) do nothing;

create or replace function public.discover_community(
  p_campus text default null,
  p_interest text default null,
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
             and author.campus_slug = group_row.campus_slug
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

revoke all on function public.discover_community(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.discover_community(text, text, text, integer) to authenticated;
comment on function public.discover_community(text, text, text, integer) is
  'Authenticated, allow-listed campus group discovery. Excludes blocked, hidden, suspended and unapproved rows before deterministic title/id keyset pagination.';

commit;
