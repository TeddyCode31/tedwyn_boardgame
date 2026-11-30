-- ==================================================================
-- MeepleTable — tournois : matchs « en cours » et création atomique
-- ==================================================================

-- Un match peut être enregistré avant d'avoir son vainqueur.
-- NULL + is_finished = true  → égalité
-- NULL + is_finished = false → match encore en cours
alter table public.matches
  add column is_finished boolean not null default true;

create index matches_tournament_finished_idx
  on public.matches (tournament_id, is_finished);

-- ------------------------------------------------------------------
-- Création d'un tournoi et de ses joueurs en une seule transaction.
-- L'utilisateur connecté est toujours le joueur n°1 (is_owner).
-- ------------------------------------------------------------------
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
    raise exception 'Vous devez être connecté.' using errcode = '42501';
  end if;

  if p_name is null or length(btrim(p_name)) = 0 then
    raise exception 'Le nom du tournoi est obligatoire.' using errcode = '22023';
  end if;

  if p_target_games is null or p_target_games < 1 then
    raise exception 'Le nombre de parties doit être positif.' using errcode = '22023';
  end if;

  if p_player_names is null or array_length(p_player_names, 1) not between 2 and 8 then
    raise exception 'Un tournoi compte entre 2 et 8 joueurs.' using errcode = '22023';
  end if;

  insert into public.tournaments (owner_id, name, target_games)
  values (v_owner, btrim(p_name), p_target_games)
  returning id into v_tournament_id;

  foreach v_name in array p_player_names loop
    if v_name is null or length(btrim(v_name)) = 0 then
      raise exception 'Chaque joueur doit avoir un nom.' using errcode = '22023';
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
  'Crée un tournoi et ses joueurs (2 à 8) ; le joueur n°1 est l''utilisateur connecté.';

revoke all on function public.create_tournament(text, integer, text[]) from public;
grant execute on function public.create_tournament(text, integer, text[]) to authenticated;
