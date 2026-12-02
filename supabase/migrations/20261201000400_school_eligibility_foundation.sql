-- Inert, private scaffolding only. No issuance, permission recording, approval,
-- redemption, eligibility checks or public access is enabled by this migration.
-- Never populate this table with student data until school/legal approval and
-- the full pre-collection permission, deletion, audit and release gates exist.
begin;

create table private.school_eligibility_drafts (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  requested_campus_slug text not null references public.campuses(slug),
  age_band text not null default 'unknown'
    check (age_band in ('unknown', '13_17', '18_19')),
  assessment_status text not null default 'pending'
    check (assessment_status = 'pending'),
  guardian_permission_status text not null default 'not_recorded'
    check (guardian_permission_status = 'not_recorded'),
  created_at timestamptz not null default clock_timestamp()
);

alter table private.school_eligibility_drafts enable row level security;
alter table private.school_eligibility_drafts force row level security;
revoke all on table private.school_eligibility_drafts from public, anon, authenticated, service_role;
comment on table private.school_eligibility_drafts is
  'Inert design scaffold, not evidence of approval or eligibility. No client or service API access.';

commit;
