-- ==================================================================
-- MeepleTable — rattachement des extensions à leurs jeux de base
--
-- Relation plusieurs-à-plusieurs volontaire : sur BoardGameGeek, une même
-- extension peut se rattacher à plusieurs jeux de base. Une simple colonne
-- `parent_bgg_id` sur `games` perdrait cette information.
--
-- AUCUNE clé étrangère vers `public.games` : BGG renvoie couramment un lien
-- vers une fiche qui n'est pas encore en cache (extension importée avant son
-- jeu de base, ou l'inverse). Une ligne « orpheline » est inoffensive et se
-- résout d'elle-même au prochain passage en cache de l'autre fiche.
--
-- Migration idempotente.
-- ==================================================================

create table if not exists public.game_expansions (
  expansion_bgg_id integer not null,
  base_bgg_id integer not null,
  created_at timestamptz not null default now(),
  primary key (expansion_bgg_id, base_bgg_id),
  constraint game_expansions_distinct check (expansion_bgg_id <> base_bgg_id)
);

create index if not exists game_expansions_base_idx
  on public.game_expansions (base_bgg_id);

comment on table public.game_expansions is
  'Liens extension → jeu de base, déduits de BoardGameGeek. Cache partagé : lecture pour tout utilisateur connecté, écriture réservée au service role.';

alter table public.game_expansions enable row level security;

-- Lecture partagée, comme `public.games`. L'écriture passe exclusivement par
-- le service role (qui contourne la RLS) : aucune politique d'écriture.
drop policy if exists "game_expansions_select_authenticated" on public.game_expansions;

create policy "game_expansions_select_authenticated"
  on public.game_expansions for select to authenticated
  using (true);
