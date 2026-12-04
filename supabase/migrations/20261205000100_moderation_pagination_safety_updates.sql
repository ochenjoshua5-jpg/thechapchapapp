-- Forward-only moderation update (Pass 2, item 2).
-- 1) Keyset-paginated, filterable safety review queue (replaces the single 50-row cap).
-- 2) Profile/post inspection with audit, shared by the queue.
-- 3) safety_update notification to the reporter when a report is resolved.
begin;

-- Queue read path. Keyset on (created_at, report_id) ascending, oldest first, so a moderator
-- works the backlog in order. Page size is capped server-side at 50.
create or replace function public.list_safety_reports(
  p_status text default 'open',
  p_target_type text default null,
  p_after_created_at timestamptz default null,
  p_after_report_id uuid default null,
  p_page_size integer default 25
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moderator_user_id uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_page_size, 25), 1), 50);
  v_items jsonb;
  v_has_more boolean := false;
  v_last_created timestamptz;
  v_last_id uuid;
begin
  perform private.assert_safety_moderator(v_moderator_user_id);
  if p_status is null or p_status not in ('open', 'actioned', 'dismissed', 'all') then
    raise exception 'Invalid moderation queue filter.' using errcode = '22023';
  end if;
  if p_target_type is not null and p_target_type not in ('profile', 'post', 'group') then
    raise exception 'Invalid moderation queue filter.' using errcode = '22023';
  end if;
  if (p_after_created_at is null) <> (p_after_report_id is null) then
    raise exception 'Invalid queue cursor.' using errcode = '22023';
  end if;
  perform private.enforce_safety_rate_limit(v_moderator_user_id, 'moderation', 120, interval '1 hour');

  select coalesce(pg_catalog.jsonb_agg(item order by ord), '[]'::jsonb)
    into v_items
    from (
      select pg_catalog.jsonb_build_object(
               'reportId', r.report_id,
               'reporterUserId', r.reporter_user_id,
               'targetType', r.target_type,
               'targetId', r.target_id,
               'subjectUserId', r.subject_user_id,
               'category', r.category,
               'details', r.details,
               'status', r.status,
               'createdAt', r.created_at,
               'updatedAt', r.updated_at
             ) as item,
             row_number() over (order by r.created_at, r.report_id) as ord
        from public.safety_reports as r
       where (p_status = 'all' or r.status = p_status)
         and (p_target_type is null or r.target_type = p_target_type)
         and (p_after_created_at is null
              or (r.created_at, r.report_id) > (p_after_created_at, p_after_report_id))
       order by r.created_at, r.report_id
       limit v_limit + 1
    ) as page
   where ord <= v_limit;

  -- Determine whether another page exists without returning the extra row.
  select exists (
    select 1 from public.safety_reports as r
     where (p_status = 'all' or r.status = p_status)
       and (p_target_type is null or r.target_type = p_target_type)
       and (p_after_created_at is null
            or (r.created_at, r.report_id) > (p_after_created_at, p_after_report_id))
     order by r.created_at, r.report_id
     offset v_limit
     limit 1
  ) into v_has_more;

  if pg_catalog.jsonb_array_length(v_items) > 0 then
    v_last_created := (v_items -> (pg_catalog.jsonb_array_length(v_items) - 1) ->> 'createdAt')::timestamptz;
    v_last_id := (v_items -> (pg_catalog.jsonb_array_length(v_items) - 1) ->> 'reportId')::uuid;
  end if;

  perform private.append_safety_audit(
    v_moderator_user_id, 'moderator', 'report_queue_viewed', 'moderation_queue', 'queue', null,
    pg_catalog.jsonb_build_object('status', p_status, 'targetType', p_target_type,
      'returnedCount', pg_catalog.jsonb_array_length(v_items), 'paged', p_after_created_at is not null)
  );

  return pg_catalog.jsonb_build_object(
    'reports', v_items,
    'hasMore', coalesce(v_has_more, false),
    'nextCursor', case when coalesce(v_has_more, false) and v_last_id is not null
      then pg_catalog.jsonb_build_object('createdAt', v_last_created, 'reportId', v_last_id)
      else null end
  );
end;
$$;
revoke all on function public.list_safety_reports(text, text, timestamptz, uuid, integer) from public, anon, service_role;
grant execute on function public.list_safety_reports(text, text, timestamptz, uuid, integer) to authenticated;

-- get_safety_review_queue stays callable for compatibility and keeps its in-function moderator
-- and filter checks. New clients use list_safety_reports for keyset pagination.

-- Inspect a report's target. Posts return their body; profiles return the safe profile fields
-- a moderator needs (display name, campus, account status, not the email or private bio).
-- Every inspection is audited. Replies are added with the replies migration.
create or replace function public.inspect_safety_report_content(p_report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report public.safety_reports%rowtype;
  v_body text;
  v_profile jsonb;
begin
  perform private.assert_safety_moderator(auth.uid());
  perform private.enforce_safety_rate_limit(auth.uid(), 'moderation', 120, interval '1 hour');
  select * into v_report from public.safety_reports where report_id = p_report_id;
  if not found then raise exception 'Report is not available.' using errcode = 'P0002'; end if;

  if v_report.target_type = 'post' then
    select body into v_body from public.community_posts where id = v_report.target_id::uuid;
    if not found then raise exception 'Report is not available.' using errcode = 'P0002'; end if;
  elsif v_report.target_type = 'profile' then
    select pg_catalog.jsonb_build_object(
             'userId', p.user_id,
             'displayName', p.display_name,
             'campusSlug', p.campus_slug,
             'accountStatus', p.account_status
           )
      into v_profile
      from public.profiles as p
     where p.user_id = v_report.target_id::uuid;
    if not found then raise exception 'Report is not available.' using errcode = 'P0002'; end if;
  end if;

  perform private.append_safety_audit(auth.uid(), 'moderator', 'report_content_viewed',
    v_report.target_type, v_report.target_id, v_report.report_id,
    pg_catalog.jsonb_build_object('targetType', v_report.target_type));

  return pg_catalog.jsonb_build_object(
    'targetType', v_report.target_type,
    'body', v_body,
    'profile', v_profile
  );
end;
$$;
revoke all on function public.inspect_safety_report_content(uuid) from public, anon, authenticated, service_role;
grant execute on function public.inspect_safety_report_content(uuid) to authenticated;

-- Resolution notifies the reporter (safety_update). Body reproduced from the original migration,
-- plus the notification insert.
create or replace function public.review_safety_report(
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

  -- Tell the reporter the outcome. The notice never names the subject, the content, or the moderator.
  if v_report.reporter_user_id is not null then
    insert into public.community_notifications(user_id, kind, title, body, target_route)
    values (
      v_report.reporter_user_id,
      'safety_update',
      'Your report was reviewed',
      case when v_next_status = 'dismissed'
        then 'We reviewed your report and did not take action on this occasion.'
        else 'We reviewed your report and took action. Thank you for helping keep the community safe.' end,
      'safety'
    );
  end if;

  return pg_catalog.jsonb_build_object(
    'reportId', v_report.report_id,
    'status', v_next_status,
    'decision', p_decision
  );
end;
$function$;

revoke all on function public.review_safety_report(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function public.review_safety_report(uuid, text, text) to authenticated;

commit;
