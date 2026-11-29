-- Day 6: owner-only profile editing and private in-app preferences.
-- No public profile query, visitor list, online-presence field, or push-delivery setting is added.

begin;

alter table public.profiles
  add column show_campus boolean not null default false,
  add column show_interests boolean not null default false,
  add column in_app_community_updates boolean not null default false,
  add column in_app_profile_tips boolean not null default false;

-- Keep authenticated access read-only at the table boundary. All profile writes pass through
-- the allow-listed SECURITY DEFINER function, which derives the subject from auth.uid().
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;

create or replace function public.get_my_profile()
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
    raise exception 'Private profile unavailable.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'displayName', v_profile.display_name,
    'campusSlug', v_profile.campus_slug,
    'pronouns', v_profile.pronouns,
    'bio', v_profile.bio,
    'interestSlugs', v_profile.interest_slugs,
    'profileVisibility', v_profile.profile_visibility,
    'showCampus', v_profile.show_campus,
    'showInterests', v_profile.show_interests,
    'inAppNotifications', jsonb_build_object(
      'campusUpdates', v_profile.in_app_community_updates,
      'profileTips', v_profile.in_app_profile_tips
    )
  );
end;
$function$;

create or replace function public.update_my_profile(p_fields jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_campus_slug text;
  v_display_name text;
  v_pronouns text;
  v_bio text;
  v_interest_slugs text[];
  v_profile_visibility text;
  v_show_campus boolean;
  v_show_interests boolean;
  v_in_app_community_updates boolean;
  v_in_app_profile_tips boolean;
  v_allowed_keys constant text[] := array[
    'campus_slug',
    'display_name',
    'pronouns',
    'bio',
    'interest_slugs',
    'profile_visibility',
    'show_campus',
    'show_interests',
    'in_app_community_updates',
    'in_app_profile_tips'
  ]::text[];
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_fields is null or jsonb_typeof(p_fields) is distinct from 'object' then
    raise exception 'Profile fields must be an object.' using errcode = '22023';
  end if;
  if p_fields = '{}'::jsonb then
    raise exception 'At least one allow-listed field is required.' using errcode = '22023';
  end if;
  if exists (
    select 1
      from jsonb_object_keys(p_fields) as supplied(key_name)
     where not (supplied.key_name = any (v_allowed_keys))
  ) then
    raise exception 'Unsupported profile field.' using errcode = '22023';
  end if;

  select profile.*
    into v_profile
    from public.profiles as profile
   where profile.user_id = v_user_id
   for update;

  if not found then
    raise exception 'Private profile unavailable.' using errcode = 'P0002';
  end if;

  v_campus_slug := v_profile.campus_slug;
  v_display_name := v_profile.display_name;
  v_pronouns := v_profile.pronouns;
  v_bio := v_profile.bio;
  v_interest_slugs := v_profile.interest_slugs;
  v_profile_visibility := v_profile.profile_visibility;
  v_show_campus := v_profile.show_campus;
  v_show_interests := v_profile.show_interests;
  v_in_app_community_updates := v_profile.in_app_community_updates;
  v_in_app_profile_tips := v_profile.in_app_profile_tips;

  if p_fields ? 'campus_slug' then
    if jsonb_typeof(p_fields -> 'campus_slug') is distinct from 'string' then
      raise exception 'Campus must be one of the sample options.' using errcode = '22023';
    end if;
    v_campus_slug := p_fields ->> 'campus_slug';
    if v_campus_slug not in ('bweyogerere', 'namugongo', 'lugazi') then
      raise exception 'Campus must be one of the sample options.' using errcode = '22023';
    end if;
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
      v_bio := nullif(btrim(p_fields ->> 'bio'), '');
      if char_length(coalesce(v_bio, '')) > 200 then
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

  if p_fields ? 'show_campus' then
    if jsonb_typeof(p_fields -> 'show_campus') is distinct from 'boolean' then
      raise exception 'Campus visibility must be a true or false value.' using errcode = '22023';
    end if;
    v_show_campus := (p_fields ->> 'show_campus')::boolean;
  end if;

  if p_fields ? 'show_interests' then
    if jsonb_typeof(p_fields -> 'show_interests') is distinct from 'boolean' then
      raise exception 'Interest visibility must be a true or false value.' using errcode = '22023';
    end if;
    v_show_interests := (p_fields ->> 'show_interests')::boolean;
  end if;

  if p_fields ? 'in_app_community_updates' then
    if jsonb_typeof(p_fields -> 'in_app_community_updates') is distinct from 'boolean' then
      raise exception 'Campus update preference must be a true or false value.' using errcode = '22023';
    end if;
    v_in_app_community_updates := (p_fields ->> 'in_app_community_updates')::boolean;
  end if;

  if p_fields ? 'in_app_profile_tips' then
    if jsonb_typeof(p_fields -> 'in_app_profile_tips') is distinct from 'boolean' then
      raise exception 'Profile tip preference must be a true or false value.' using errcode = '22023';
    end if;
    v_in_app_profile_tips := (p_fields ->> 'in_app_profile_tips')::boolean;
  end if;

  update public.profiles as profile
     set campus_slug = v_campus_slug,
         display_name = v_display_name,
         pronouns = v_pronouns,
         bio = v_bio,
         interest_slugs = v_interest_slugs,
         profile_visibility = v_profile_visibility,
         show_campus = v_show_campus,
         show_interests = v_show_interests,
         in_app_community_updates = v_in_app_community_updates,
         in_app_profile_tips = v_in_app_profile_tips,
         updated_at = clock_timestamp()
   where profile.user_id = v_user_id;

  return public.get_my_profile();
end;
$function$;

revoke all on function public.get_my_profile() from public, anon, authenticated;
revoke all on function public.update_my_profile(jsonb) from public, anon, authenticated;
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.update_my_profile(jsonb) to authenticated;

commit;
