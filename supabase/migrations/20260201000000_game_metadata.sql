-- ==================================================================
-- MeepleTable — métadonnées BoardGameGeek supplémentaires
--
-- Ajoute au cache partagé `games` les champs nécessaires :
--   * `type`        → distinguer jeu de base et extension (phase extensions)
--   * `weight`      → complexité BGG (1 à 5)
--   * `min_age`     → âge minimum recommandé
--   * `min_playtime` / `max_playtime` → fourchette de durée réelle
--
-- Toutes les colonnes sont NULLABLES : aucune reprise de données n'est
-- nécessaire, et les lignes déjà en cache continuent de fonctionner à
-- l'identique jusqu'à leur prochain rafraîchissement (30 jours, ou via le
-- bouton « rafraîchir » de la collection).
--
-- Migration idempotente : elle peut être rejouée sans dommage.
-- ==================================================================

alter table public.games
  add column if not exists type text not null default 'base',
  add column if not exists weight numeric(3, 2),
  add column if not exists min_age smallint,
  add column if not exists min_playtime smallint,
  add column if not exists max_playtime smallint;

-- Contraintes ajoutées séparément pour rester rejouables.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'games_type_check'
  ) then
    alter table public.games
      add constraint games_type_check check (type in ('base', 'expansion'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'games_weight_check'
  ) then
    alter table public.games
      add constraint games_weight_check
      check (weight is null or (weight >= 1 and weight <= 5));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'games_min_age_check'
  ) then
    alter table public.games
      add constraint games_min_age_check
      check (min_age is null or (min_age >= 1 and min_age <= 25));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'games_min_playtime_check'
  ) then
    alter table public.games
      add constraint games_min_playtime_check
      check (min_playtime is null or min_playtime > 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'games_max_playtime_check'
  ) then
    alter table public.games
      add constraint games_max_playtime_check
      check (max_playtime is null or max_playtime > 0);
  end if;
end
$$;

create index if not exists games_type_idx on public.games (type);
create index if not exists games_weight_idx on public.games (weight);

comment on column public.games.type is
  'base ou expansion, d''après le type BoardGameGeek de la fiche.';
comment on column public.games.weight is
  'Complexité moyenne BGG (statistics.ratings.averageweight), 1 à 5. NULL si non notée.';
comment on column public.games.min_age is
  'Âge minimum recommandé par l''éditeur (minage BGG). NULL si absent.';
