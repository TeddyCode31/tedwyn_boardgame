-- ==================================================================
-- MeepleTable — schéma initial
-- Profils, cache des jeux, collection, réglages, tournois, matchs.
-- RLS activée sur toutes les tables.
-- ==================================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------
-- Types
-- ------------------------------------------------------------------
create type public.game_duration as enum ('fast', 'mid', 'big');
create type public.game_option_kind as enum ('boolean', 'choice');
create type public.tournament_status as enum ('active', 'finished');

-- ------------------------------------------------------------------
-- Profils
-- ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Joueur' check (length(btrim(display_name)) > 0),
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'Profil public minimal, un par utilisateur authentifié.';

-- Création automatique du profil à l''inscription.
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
      'Joueur'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ------------------------------------------------------------------
-- Cache partagé des jeux BoardGameGeek
-- ------------------------------------------------------------------
create table public.games (
  bgg_id integer primary key,
  name text not null,
  year integer,
  description text,
  image_url text,
  thumbnail_url text,
  rating numeric(4, 2) check (rating is null or (rating >= 0 and rating <= 10)),
  min_players smallint check (min_players is null or min_players > 0),
  max_players smallint check (max_players is null or max_players > 0),
  playing_time smallint check (playing_time is null or playing_time > 0),
  cached_at timestamptz not null default now()
);

comment on table public.games is
  'Cache partagé des fiches BoardGameGeek. Lecture pour les utilisateurs connectés, écriture réservée au service role.';

-- ------------------------------------------------------------------
-- Collection
-- ------------------------------------------------------------------
create table public.collection_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  bgg_id integer references public.games (bgg_id) on delete set null,
  custom_name text,
  custom_image_url text,
  duration public.game_duration,
  notes text,
  created_at timestamptz not null default now(),
  constraint collection_items_game_check
    check (bgg_id is not null or nullif(btrim(custom_name), '') is not null),
  constraint collection_items_unique_bgg unique (user_id, bgg_id)
);

create index collection_items_user_id_idx on public.collection_items (user_id);
create index collection_items_bgg_id_idx on public.collection_items (bgg_id);

-- ------------------------------------------------------------------
-- Réglages / extensions optionnels d'un jeu
-- ------------------------------------------------------------------
create table public.game_options (
  id uuid primary key default gen_random_uuid(),
  collection_item_id uuid not null references public.collection_items (id) on delete cascade,
  label text not null check (length(btrim(label)) > 0),
  kind public.game_option_kind not null default 'boolean',
  choices text[],
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint game_options_choices_check check (
    (kind = 'boolean' and (choices is null or cardinality(choices) = 0))
    or (kind = 'choice' and choices is not null and cardinality(choices) >= 2)
  )
);

create index game_options_collection_item_id_idx on public.game_options (collection_item_id);

-- ------------------------------------------------------------------
-- Tournois
-- ------------------------------------------------------------------
create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  target_games integer not null check (target_games > 0),
  status public.tournament_status not null default 'active',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index tournaments_owner_id_idx on public.tournaments (owner_id, status);

create table public.tournament_players (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) > 0),
  user_id uuid references public.profiles (id) on delete set null,
  is_owner boolean not null default false,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint tournament_players_id_tournament_key unique (id, tournament_id)
);

create index tournament_players_tournament_id_idx on public.tournament_players (tournament_id, position);

-- ------------------------------------------------------------------
-- Matchs
-- ------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  collection_item_id uuid references public.collection_items (id) on delete set null,
  game_name text not null check (length(btrim(game_name)) > 0),
  game_bgg_id integer,
  played_at date not null default current_date,
  winner_player_id uuid,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  created_at timestamptz not null default now(),
  -- Le vainqueur doit être un joueur du même tournoi.
  constraint matches_winner_same_tournament_fkey
    foreign key (winner_player_id, tournament_id)
    references public.tournament_players (id, tournament_id)
    on delete set null (winner_player_id)
);

create index matches_tournament_id_idx on public.matches (tournament_id, played_at desc);
create index matches_game_bgg_id_idx on public.matches (game_bgg_id);
create index matches_winner_player_id_idx on public.matches (winner_player_id);

-- ------------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.collection_items enable row level security;
alter table public.game_options enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_players enable row level security;
alter table public.matches enable row level security;

-- Profils : chacun ne voit et ne modifie que le sien.
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Jeux : lecture partagée pour les utilisateurs connectés, écriture serveur uniquement.
create policy "games_select_authenticated"
  on public.games for select to authenticated
  using (true);

-- Collection : tout est rattaché à l'utilisateur.
create policy "collection_items_all_own"
  on public.collection_items for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Réglages : via la collection de l'utilisateur.
create policy "game_options_all_own"
  on public.game_options for all to authenticated
  using (
    exists (
      select 1
      from public.collection_items ci
      where ci.id = game_options.collection_item_id
        and ci.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.collection_items ci
      where ci.id = game_options.collection_item_id
        and ci.user_id = (select auth.uid())
    )
  );

-- Tournois : propriétaire uniquement.
create policy "tournaments_all_own"
  on public.tournaments for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Joueurs : via le tournoi du propriétaire.
create policy "tournament_players_all_own"
  on public.tournament_players for all to authenticated
  using (
    exists (
      select 1
      from public.tournaments t
      where t.id = tournament_players.tournament_id
        and t.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.tournaments t
      where t.id = tournament_players.tournament_id
        and t.owner_id = (select auth.uid())
    )
  );

-- Matchs : via le tournoi du propriétaire.
create policy "matches_all_own"
  on public.matches for all to authenticated
  using (
    exists (
      select 1
      from public.tournaments t
      where t.id = matches.tournament_id
        and t.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.tournaments t
      where t.id = matches.tournament_id
        and t.owner_id = (select auth.uid())
    )
  );

-- ------------------------------------------------------------------
-- Agrégat anonyme : tendances de l'application
-- ------------------------------------------------------------------
create or replace function public.trending_app_games(days integer default 30, lim integer default 10)
returns table (
  bgg_id integer,
  name text,
  image_url text,
  matches_count bigint,
  collectors_count bigint
)
language sql
security definer
set search_path = ''
stable
as $$
  with params as (
    select
      greatest(coalesce(days, 30), 1)::integer as period_days,
      greatest(coalesce(lim, 10), 1)::integer as row_limit
  ),
  played as (
    select
      m.game_bgg_id,
      count(*)::bigint as matches_count
    from public.matches m
    cross join params p
    where m.game_bgg_id is not null
      and m.played_at >= current_date - (p.period_days - 1)
    group by m.game_bgg_id
  ),
  collected as (
    select
      ci.bgg_id,
      count(distinct ci.user_id)::bigint as collectors_count
    from public.collection_items ci
    where ci.bgg_id is not null
    group by ci.bgg_id
  )
  select
    g.bgg_id,
    g.name,
    g.image_url,
    coalesce(pl.matches_count, 0)::bigint as matches_count,
    coalesce(co.collectors_count, 0)::bigint as collectors_count
  from public.games g
  left join played pl on pl.game_bgg_id = g.bgg_id
  left join collected co on co.bgg_id = g.bgg_id
  cross join params p
  where coalesce(pl.matches_count, 0) > 0
     or coalesce(co.collectors_count, 0) > 0
  order by
    coalesce(pl.matches_count, 0) desc,
    coalesce(co.collectors_count, 0) desc,
    g.name asc
  limit (select row_limit from params);
$$;

comment on function public.trending_app_games(integer, integer) is
  'Compteurs anonymes (matchs sur la période + collectionneurs) pour les tendances de l''app. Aucune donnée personnelle.';

revoke all on function public.trending_app_games(integer, integer) from public;
grant execute on function public.trending_app_games(integer, integer) to anon, authenticated, service_role;
