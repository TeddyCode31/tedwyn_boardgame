-- ==================================================================
-- MeepleTable - English profile default and tournament errors
--
-- Replaces the remaining French server-side strings:
--   * profiles.display_name default and the new-user trigger fallback:
--     'Joueur' -> 'Player' (affects new profiles only);
--   * create_tournament exception messages shown to the user.
--
-- No table or column is changed, and existing profile names are kept
-- as-is. Idempotent: safe to paste more than once.
-- ==================================================================

alter table public.profiles
  alter column display_name set default 'Player';

comment on column public.profiles.display_name is
  'Display name shown in the app. Defaults to Player for new profiles.';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(split_part(coalesce(new.email, ''), '@', 1)), ''),
      'Player'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.create_tournament(
  p_name text,
  p_target_games integer,
  p_player_names text[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_tournament_id uuid;
  v_name text;
  v_position smallint := 0;
begin
  if v_owner is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  if p_name is null or length(btrim(p_name)) = 0 then
    raise exception 'The tournament name is required.' using errcode = '22023';
  end if;

  if p_target_games is null or p_target_games < 1 then
    raise exception 'The number of matches must be positive.' using errcode = '22023';
  end if;

  if p_player_names is null or array_length(p_player_names, 1) not between 2 and 8 then
    raise exception 'A tournament must have between 2 and 8 players.' using errcode = '22023';
  end if;

  insert into public.tournaments (owner_id, name, target_games)
  values (v_owner, btrim(p_name), p_target_games)
  returning id into v_tournament_id;

  foreach v_name in array p_player_names loop
    if v_name is null or length(btrim(v_name)) = 0 then
      raise exception 'Every player must have a name.' using errcode = '22023';
    end if;

    v_position := v_position + 1;

    insert into public.tournament_players (
      tournament_id,
      display_name,
      user_id,
      is_owner,
      position
    )
    values (
      v_tournament_id,
      btrim(v_name),
      case when v_position = 1 then v_owner else null end,
      v_position = 1,
      v_position
    );
  end loop;

  return v_tournament_id;
end;
$$;

comment on function public.create_tournament(text, integer, text[]) is
  'Creates a tournament and its players (2 to 8); player 1 is the signed-in user.';

revoke all on function public.create_tournament(text, integer, text[]) from public;
grant execute on function public.create_tournament(text, integer, text[]) to authenticated;
