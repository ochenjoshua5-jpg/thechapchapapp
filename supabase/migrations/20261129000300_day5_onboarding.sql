-- Day 5: resumable owner-scoped onboarding for the local prototype.
-- Only allow-listed profile/consent fields are writable through validated RPCs.
-- Age, DOB, campus role, school evidence, and client-set verification flags do not exist.

begin;

alter table public.profiles
  add column campus_slug text references public.campuses (slug),
  add column onboarding_step text not null default 'campus',
  add column consent_state text not null default 'pending',
  add column consent_version text,
  add column consent_accepted_at timestamptz,
  add column display_name text,
  add column pronouns text,
  add column bio text,
  add column interest_slugs text[] not null default '{}'::text[],
  add column profile_visibility text not null default 'restricted',
  add column onboarding_completed_at timestamptz,
  add column verification_status text not null default 'pending',
  add column updated_at timestamptz not null default now(),
  add constraint profiles_onboarding_step_allowlist
    check (onboarding_step in ('campus', 'age-consent', 'profile', 'interests', 'privacy', 'welcome')),
  add constraint profiles_consent_state_allowlist
    check (consent_state in ('pending', 'accepted')),
  add constraint profiles_consent_version_state_consistency
    check (
      (consent_state = 'pending' and consent_version is null and consent_accepted_at is null)
      or (
        consent_state = 'accepted'
        and consent_version = 'chapchap-onboarding-notice-v1'
        and consent_accepted_at is not null
      )
    ),
  add constraint profiles_display_name_allowlist
    check (
      display_name is null
      or (
        display_name = btrim(display_name)
        and char_length(display_name) between 1 and 40
        and display_name !~ '[[:cntrl:]]'
      )
    ),
  add constraint profiles_pronouns_allowlist
    check (pronouns is null or pronouns in ('he-him', 'she-her', 'they-them')),
  add constraint profiles_bio_length_limit
    check (bio is null or char_length(bio) <= 200),
  add constraint profiles_interest_allowlist
    check (
      cardinality(interest_slugs) <= 8
      and interest_slugs <@ array[
        'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games'
      ]::text[]
    ),
  add constraint profiles_visibility_allowlist
    check (profile_visibility in ('restricted', 'campus')),
  -- Until a separately reviewed, authorized school workflow exists, even privileged SQL cannot set verified.
  add constraint profiles_verification_stays_pending
    check (verification_status = 'pending'),
  add constraint profiles_completed_state_consistency
    check (
      onboarding_completed_at is null
      or (
        onboarding_step = 'welcome'
        and campus_slug is not null
        and consent_state = 'accepted'
        and display_name is not null
      )
    );

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

-- Keep private rows owner-readable only. Writes happen only through the allow-listed RPCs below.
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;

create or replace function public.get_my_onboarding_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select profile.*
    into v_profile
    from public.profiles as profile
   where profile.user_id = v_user_id;

  if not found then
    raise exception 'Onboarding state unavailable.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'step', v_profile.onboarding_step,
    'isComplete', v_profile.onboarding_completed_at is not null,
    'campusSlug', v_profile.campus_slug,
    'consentState', v_profile.consent_state,
    'consentVersion', v_profile.consent_version,
    'displayName', v_profile.display_name,
    'pronouns', v_profile.pronouns,
    'bio', v_profile.bio,
    'interestSlugs', v_profile.interest_slugs,
    'profileVisibility', v_profile.profile_visibility,
    'verificationStatus', v_profile.verification_status
  );
end;
$function$;

create or replace function public.save_my_onboarding_step(p_step text, p_fields jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_campus_slug text;
  v_consent_state text;
  v_consent_version text;
  v_consent_accepted_at timestamptz;
  v_display_name text;
  v_pronouns text;
  v_bio text;
  v_interest_slugs text[];
  v_profile_visibility text;
  v_consent_version_current constant text := 'chapchap-onboarding-notice-v1';
  v_allowed_keys constant text[] := array[
    'campus_slug',
    'consent_state',
    'consent_version',
    'display_name',
    'pronouns',
    'bio',
    'interest_slugs',
    'profile_visibility'
  ]::text[];
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if p_step is null or p_step not in ('campus', 'age-consent', 'profile', 'interests', 'privacy', 'welcome') then
    raise exception 'Unsupported onboarding step.' using errcode = '22023';
  end if;
  if p_fields is null or jsonb_typeof(p_fields) is distinct from 'object' then
    raise exception 'Onboarding fields must be an object.' using errcode = '22023';
  end if;
  if exists (
    select 1
      from jsonb_object_keys(p_fields) as supplied(key_name)
     where not (supplied.key_name = any (v_allowed_keys))
  ) then
    raise exception 'Unsupported onboarding field.' using errcode = '22023';
  end if;

  select profile.*
    into v_profile
    from public.profiles as profile
   where profile.user_id = v_user_id
   for update;

  if not found then
    raise exception 'Onboarding state unavailable.' using errcode = 'P0002';
  end if;
  if v_profile.onboarding_completed_at is not null then
    raise exception 'Onboarding is already complete.' using errcode = 'P0001';
  end if;

  v_campus_slug := v_profile.campus_slug;
  v_consent_state := v_profile.consent_state;
  v_consent_version := v_profile.consent_version;
  v_consent_accepted_at := v_profile.consent_accepted_at;
  v_display_name := v_profile.display_name;
  v_pronouns := v_profile.pronouns;
  v_bio := v_profile.bio;
  v_interest_slugs := v_profile.interest_slugs;
  v_profile_visibility := v_profile.profile_visibility;

  if p_fields ? 'campus_slug' then
    if jsonb_typeof(p_fields -> 'campus_slug') is distinct from 'string' then
      raise exception 'Campus must be one of the sample options.' using errcode = '22023';
    end if;
    v_campus_slug := p_fields ->> 'campus_slug';
    if v_campus_slug not in ('bweyogerere', 'namugongo', 'lugazi') then
      raise exception 'Campus must be one of the sample options.' using errcode = '22023';
    end if;
  end if;

  if p_fields ? 'consent_state' or p_fields ? 'consent_version' then
    if jsonb_typeof(p_fields -> 'consent_state') is distinct from 'string'
      or jsonb_typeof(p_fields -> 'consent_version') is distinct from 'string'
      or (p_fields ->> 'consent_state') is distinct from 'accepted'
      or (p_fields ->> 'consent_version') is distinct from v_consent_version_current then
      raise exception 'Accept the current onboarding notice to continue.' using errcode = '22023';
    end if;
    v_consent_state := 'accepted';
    v_consent_version := v_consent_version_current;
    v_consent_accepted_at := coalesce(v_consent_accepted_at, clock_timestamp());
  end if;

  if p_fields ? 'display_name' then
    if jsonb_typeof(p_fields -> 'display_name') is distinct from 'string' then
      raise exception 'Display name must be text.' using errcode = '22023';
    end if;
    v_display_name := btrim(p_fields ->> 'display_name');
    if char_length(v_display_name) not between 1 and 40 or v_display_name ~ '[[:cntrl:]]' then
      raise exception 'Display names must be 1–40 characters.' using errcode = '22023';
    end if;
  end if;

  if p_fields ? 'pronouns' then
    if jsonb_typeof(p_fields -> 'pronouns') = 'null' then
      v_pronouns := null;
    elsif jsonb_typeof(p_fields -> 'pronouns') = 'string'
      and (p_fields ->> 'pronouns') in ('he-him', 'she-her', 'they-them') then
      v_pronouns := p_fields ->> 'pronouns';
    else
      raise exception 'Choose one of the listed pronoun options, or leave it blank.' using errcode = '22023';
    end if;
  end if;

  if p_fields ? 'bio' then
    if jsonb_typeof(p_fields -> 'bio') = 'null' then
      v_bio := null;
    elsif jsonb_typeof(p_fields -> 'bio') = 'string' then
      v_bio := p_fields ->> 'bio';
      if char_length(v_bio) > 200 then
        raise exception 'Short bio must be 200 characters or fewer.' using errcode = '22023';
      end if;
    else
      raise exception 'Short bio must be text.' using errcode = '22023';
    end if;
  end if;

  if p_fields ? 'interest_slugs' then
    if jsonb_typeof(p_fields -> 'interest_slugs') is distinct from 'array' then
      raise exception 'Interests must be a list of sample options.' using errcode = '22023';
    end if;
    if exists (
      select 1
        from jsonb_array_elements(p_fields -> 'interest_slugs') as selected(item)
       where jsonb_typeof(selected.item) is distinct from 'string'
    ) then
      raise exception 'Interests must be a list of sample options.' using errcode = '22023';
    end if;

    select coalesce(array_agg(selected.value order by selected.ordinality), '{}'::text[])
      into v_interest_slugs
      from jsonb_array_elements_text(p_fields -> 'interest_slugs') with ordinality as selected(value, ordinality);

    if cardinality(v_interest_slugs) > 8
      or not (v_interest_slugs <@ array[
        'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games'
      ]::text[])
      or (select count(*) <> count(distinct selected.value) from unnest(v_interest_slugs) as selected(value)) then
      raise exception 'Choose each listed sample interest at most once.' using errcode = '22023';
    end if;
  end if;

  if p_fields ? 'profile_visibility' then
    if jsonb_typeof(p_fields -> 'profile_visibility') is distinct from 'string'
      or (p_fields ->> 'profile_visibility') not in ('restricted', 'campus') then
      raise exception 'Choose one of the available privacy settings.' using errcode = '22023';
    end if;
    v_profile_visibility := p_fields ->> 'profile_visibility';
  end if;

  if p_step <> 'campus' and v_campus_slug is null then
    raise exception 'Choose a campus before continuing.' using errcode = 'P0001';
  end if;
  if p_step in ('profile', 'interests', 'privacy', 'welcome')
    and (v_consent_state is distinct from 'accepted' or v_consent_version is distinct from v_consent_version_current) then
    raise exception 'Review the onboarding notice before continuing.' using errcode = 'P0001';
  end if;
  if p_step in ('interests', 'privacy', 'welcome') and v_display_name is null then
    raise exception 'Add a display name before continuing.' using errcode = 'P0001';
  end if;

  update public.profiles as profile
     set campus_slug = v_campus_slug,
         onboarding_step = p_step,
         consent_state = v_consent_state,
         consent_version = v_consent_version,
         consent_accepted_at = v_consent_accepted_at,
         display_name = v_display_name,
         pronouns = v_pronouns,
         bio = v_bio,
         interest_slugs = v_interest_slugs,
         profile_visibility = v_profile_visibility,
         updated_at = clock_timestamp()
   where profile.user_id = v_user_id;

  return public.get_my_onboarding_state();
end;
$function$;

create or replace function public.complete_my_onboarding()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select profile.*
    into v_profile
    from public.profiles as profile
   where profile.user_id = v_user_id
   for update;

  if not found then
    raise exception 'Onboarding state unavailable.' using errcode = 'P0002';
  end if;
  if v_profile.onboarding_completed_at is not null then
    return public.get_my_onboarding_state();
  end if;
  if v_profile.onboarding_step <> 'welcome'
    or v_profile.campus_slug is null
    or v_profile.consent_state <> 'accepted'
    or v_profile.consent_version <> 'chapchap-onboarding-notice-v1'
    or v_profile.display_name is null then
    raise exception 'Finish the required onboarding steps before continuing.' using errcode = 'P0001';
  end if;

  update public.profiles as profile
     set onboarding_completed_at = clock_timestamp(),
         updated_at = clock_timestamp()
   where profile.user_id = v_user_id;

  return public.get_my_onboarding_state();
end;
$function$;

revoke all on function public.get_my_onboarding_state() from public, anon, authenticated;
revoke all on function public.save_my_onboarding_step(text, jsonb) from public, anon, authenticated;
revoke all on function public.complete_my_onboarding() from public, anon, authenticated;
grant execute on function public.get_my_onboarding_state() to authenticated;
grant execute on function public.save_my_onboarding_step(text, jsonb) to authenticated;
grant execute on function public.complete_my_onboarding() to authenticated;

commit;
