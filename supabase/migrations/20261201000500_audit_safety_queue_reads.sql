-- Audit successful moderator queue reads; preserves the existing RPC grant and scope.
-- This is not delivery alerting, campus scoping, or a staffed moderation service.
begin;

create or replace function public.get_safety_review_queue(p_status text default 'open', p_page_size integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_moderator_user_id uuid := auth.uid();
  v_reports jsonb;
begin
  perform private.assert_safety_moderator(v_moderator_user_id);
  if p_status is null or p_status not in ('open', 'actioned', 'dismissed', 'all')
    or p_page_size is null or p_page_size < 1 or p_page_size > 50 then
    raise exception 'Invalid moderation queue filter.' using errcode = '22023';
  end if;
  perform private.enforce_safety_rate_limit(v_moderator_user_id, 'moderation', 120, interval '1 hour');

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'reportId', report.report_id,
        'reporterUserId', report.reporter_user_id,
        'targetType', report.target_type,
        'targetId', report.target_id,
        'subjectUserId', report.subject_user_id,
        'category', report.category,
        'details', report.details,
        'status', report.status,
        'createdAt', report.created_at,
        'updatedAt', report.updated_at
      ) order by report.created_at, report.report_id
    ),
    '[]'::jsonb
  )
    into v_reports
    from (
      select report_row.*
        from public.safety_reports as report_row
       where p_status = 'all' or report_row.status = p_status
       order by report_row.created_at, report_row.report_id
       limit p_page_size
    ) as report;

  -- Record successful authorized reads without duplicating sensitive evidence.
  perform private.append_safety_audit(
    v_moderator_user_id, 'moderator', 'report_queue_viewed', 'moderation_queue', 'queue', null,
    pg_catalog.jsonb_build_object('status', p_status, 'returnedCount', pg_catalog.jsonb_array_length(v_reports))
  );

  return pg_catalog.jsonb_build_object('reports', v_reports);
end;
$function$;

commit;
