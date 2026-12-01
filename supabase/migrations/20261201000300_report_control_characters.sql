-- Preserve existing function permissions; enforce the same detail policy on the server.
begin;

create or replace function public.create_safety_report(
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

  -- Validate before trimming so leading/trailing controls cannot disappear.
  if p_details is not null and (p_details ~ '[[:cntrl:]]'
    or p_details ~ ('[' || pg_catalog.chr(128) || '-' || pg_catalog.chr(159) || ']')) then
    raise exception 'Additional details cannot contain control characters.' using errcode = '22023';
  end if;
  v_details := nullif(pg_catalog.btrim(coalesce(p_details, '')), '');
  if v_details is not null and (
    pg_catalog.char_length(v_details) > 500
    or pg_catalog.octet_length(v_details) > 2000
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

commit;
