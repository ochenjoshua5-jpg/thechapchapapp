-- Reply reports, reply moderation, and the Daily Question (Pass 1 item 6 and Pass 2 item 2). Forward-only.
begin;

alter table public.safety_reports drop constraint safety_reports_target_type_check;
alter table public.safety_reports add constraint safety_reports_target_type_check
  check (target_type in ('profile', 'post', 'group', 'reply'));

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
  elsif p_target_type = 'reply' then
    if pg_catalog.length(p_target_id) <> 36
      or p_target_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    select reply.author_user_id, post.campus_slug
      into v_subject_user_id, v_target_campus
      from public.community_post_replies as reply
      join public.community_posts as post
        on post.id = reply.post_id
       and post.moderation_state = 'approved'
      join public.profiles as author
        on author.user_id = reply.author_user_id
       and author.account_status = 'active'
       and author.consent_state = 'accepted'
       and author.onboarding_completed_at is not null
       and coalesce(author.campus_slug, 'open-community') = post.campus_slug
     where reply.id = p_target_id::uuid
       and reply.moderation_state = 'approved';
    if not found or v_target_campus is distinct from v_actor_campus
      or v_subject_user_id = p_actor_user_id then
      raise exception 'Safety target is not available.' using errcode = '42501';
    end if;
    return v_subject_user_id;
  else
    raise exception 'Unsupported safety target.' using errcode = '22023';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.inspect_safety_report_content(p_report_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  elsif v_report.target_type = 'reply' then
    select reply.body into v_body
      from public.community_post_replies as reply
     where reply.id = v_report.target_id::uuid;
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
$function$;

CREATE OR REPLACE FUNCTION public.review_safety_report(p_report_id uuid, p_decision text, p_moderator_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    elsif v_report.target_type = 'reply' then
      update public.community_post_replies
         set moderation_state = 'removed',
             moderated_at = clock_timestamp()
       where id = v_report.target_id::uuid
         and moderation_state = 'approved';
      if not found and not exists (
        select 1 from public.community_post_replies as reply
         where reply.id = v_report.target_id::uuid and reply.moderation_state = 'removed'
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


-- One Daily Question per campus per local day (Africa/Kampala). The question is an ordinary approved
-- post, so replies, reports and blocks work on it exactly as they do on any post.
create table public.community_daily_questions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.community_posts (id) on delete cascade,
  campus_slug text not null references public.campuses (slug),
  question_date date not null,
  created_at timestamptz not null default clock_timestamp(),
  unique (campus_slug, question_date)
);
alter table public.community_daily_questions enable row level security;
alter table public.community_daily_questions force row level security;
revoke all on public.community_daily_questions from public, anon, authenticated, service_role;

-- Moderators publish questions. Authorship is the moderator account; the post is approved on publish.
create function public.publish_daily_question(p_campus_slug text, p_question text, p_question_date date default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_moderator_user_id uuid := auth.uid();
  v_body text;
  v_date date := coalesce(p_question_date, (pg_catalog.now() at time zone 'Africa/Kampala')::date);
  v_post_id uuid;
  v_created_at timestamptz;
begin
  perform private.assert_safety_moderator(v_moderator_user_id);
  if p_campus_slug is null or not exists (
    select 1 from public.campuses as campus
     where campus.slug = p_campus_slug and (campus.is_selectable or campus.slug = 'open-community')
  ) then
    raise exception 'Choose a valid campus for the question.' using errcode = '22023';
  end if;
  v_body := btrim(coalesce(p_question, ''));
  if char_length(v_body) not between 1 and 500
    or octet_length(v_body) > 2000
    or pg_catalog.translate(v_body, E'\n\t', '') ~ '[[:cntrl:]]' then
    raise exception 'Questions must be 1–500 characters of plain text.' using errcode = '22023';
  end if;
  if exists (select 1 from public.community_daily_questions as q
              where q.campus_slug = p_campus_slug and q.question_date = v_date) then
    raise exception 'A question is already published for this day.' using errcode = '23505';
  end if;

  insert into public.community_posts (author_user_id, campus_slug, post_kind, body, moderation_state, moderated_at)
  values (v_moderator_user_id, p_campus_slug, 'text', v_body, 'approved', clock_timestamp())
  returning id, created_at into v_post_id, v_created_at;

  insert into public.community_daily_questions (post_id, campus_slug, question_date)
  values (v_post_id, p_campus_slug, v_date);

  perform private.append_safety_audit(v_moderator_user_id, 'moderator', 'daily_question_published',
    'post', v_post_id::text, null,
    pg_catalog.jsonb_build_object('campusSlug', p_campus_slug, 'questionDate', v_date));

  return pg_catalog.jsonb_build_object('questionId', v_post_id, 'questionDate', v_date, 'createdAt', v_created_at);
end;
$$;

-- Today's question for the viewer's campus, or null. Visibility matches the feed.
create function public.get_daily_question()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_campus text := public.ugc_private_actor_campus();
  v_today date := (pg_catalog.now() at time zone 'Africa/Kampala')::date;
  v_result jsonb;
begin
  select pg_catalog.jsonb_build_object(
           'questionId', post.id,
           'body', post.body,
           'createdAt', post.created_at,
           'questionDate', q.question_date)
    into v_result
    from public.community_daily_questions as q
    join public.community_posts as post
      on post.id = q.post_id
     and post.moderation_state = 'approved'
   where q.campus_slug = v_campus
     and q.question_date = v_today;
  return v_result;
end;
$$;

revoke all on function public.publish_daily_question(text, text, date) from public, anon, service_role;
revoke all on function public.get_daily_question() from public, anon, service_role;
grant execute on function public.publish_daily_question(text, text, date) to authenticated;
grant execute on function public.get_daily_question() to authenticated;

commit;
