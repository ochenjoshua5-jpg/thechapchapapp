-- Optional campus in onboarding only. Existing campus-dependent community and safety
-- RPCs continue to fail closed without a campus; no eligibility or verification is granted.
begin;
alter table public.profiles drop constraint profiles_completed_state_consistency;
alter table public.profiles add constraint profiles_completed_state_consistency check (
  onboarding_completed_at is null or (onboarding_step = 'welcome' and consent_state = 'accepted' and display_name is not null)
);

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
    if jsonb_typeof(p_fields -> 'campus_slug') = 'null' then
      v_campus_slug := null;
    elsif jsonb_typeof(p_fields -> 'campus_slug') = 'string'
      and (p_fields ->> 'campus_slug') in ('bweyogerere', 'namugongo', 'lugazi') then
      v_campus_slug := p_fields ->> 'campus_slug';
    else
      raise exception 'Invalid campus.' using errcode = '22023';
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

commit;
