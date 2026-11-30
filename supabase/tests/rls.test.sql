-- ==================================================================
-- Tests RLS MeepleTable (pgTAP)
-- Lancer avec : supabase test db
--
-- Vérifie qu'un utilisateur B ne voit ni ne modifie les données de A,
-- et que les agrégats anonymes restent accessibles.
-- ==================================================================

begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

-- ------------------------------------------------------------------
-- Jeu de données : deux utilisateurs
-- ------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email)
values
  (
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'alice@example.test'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'bob@example.test'
  );

insert into public.games (bgg_id, name)
values (9001, 'Jeu de test');

-- ------------------------------------------------------------------
-- Alice crée sa collection, un tournoi et un match
-- ------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.profiles),
  1::bigint,
  'Alice ne voit que son propre profil'
);

insert into public.collection_items (id, user_id, bgg_id, duration)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '11111111-1111-1111-1111-111111111111',
  9001,
  'mid'
);

insert into public.game_options (collection_item_id, label, kind, choices)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Plateau',
  'choice',
  array['eau', 'terre']
);

insert into public.tournaments (id, owner_id, name, target_games)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '11111111-1111-1111-1111-111111111111',
  'Tournoi d''Alice',
  10
);

insert into public.tournament_players (id, tournament_id, display_name, user_id, is_owner, position)
values
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Alice',
    '11111111-1111-1111-1111-111111111111',
    true,
    1
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Bob',
    null,
    false,
    2
  );

insert into public.matches (
  tournament_id,
  collection_item_id,
  game_name,
  game_bgg_id,
  winner_player_id
)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Jeu de test',
  9001,
  'cccccccc-cccc-cccc-cccc-cccccccccccc'
);

select is(
  (select count(*) from public.collection_items),
  1::bigint,
  'Alice voit sa fiche de collection'
);

select is(
  (select count(*) from public.game_options),
  1::bigint,
  'Alice voit les réglages de sa fiche'
);

select is(
  (select count(*) from public.tournaments),
  1::bigint,
  'Alice voit son tournoi'
);

select is(
  (select count(*) from public.matches),
  1::bigint,
  'Alice voit son match'
);

-- ------------------------------------------------------------------
-- Bob ne voit rien de tout cela
-- ------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.profiles),
  1::bigint,
  'Bob ne voit que son propre profil'
);

select is(
  (select count(*) from public.collection_items),
  0::bigint,
  'Bob ne voit pas la collection d''Alice'
);

select is(
  (select count(*) from public.game_options),
  0::bigint,
  'Bob ne voit pas les réglages d''Alice'
);

select is(
  (select count(*) from public.tournaments),
  0::bigint,
  'Bob ne voit pas le tournoi d''Alice'
);

select is(
  (select count(*) from public.tournament_players),
  0::bigint,
  'Bob ne voit pas les joueurs du tournoi d''Alice'
);

select is(
  (select count(*) from public.matches),
  0::bigint,
  'Bob ne voit pas les matchs d''Alice'
);

select throws_ok(
  $sql$
    insert into public.collection_items (user_id, bgg_id)
    values ('11111111-1111-1111-1111-111111111111', 9001)
  $sql$,
  '42501',
  null,
  'Bob ne peut pas écrire dans la collection d''Alice'
);

select throws_ok(
  $sql$
    insert into public.tournaments (owner_id, name, target_games)
    values ('11111111-1111-1111-1111-111111111111', 'Intrusion', 5)
  $sql$,
  '42501',
  null,
  'Bob ne peut pas créer un tournoi au nom d''Alice'
);

-- ------------------------------------------------------------------
-- Données partagées et agrégats anonymes
-- ------------------------------------------------------------------
select is(
  (select count(*) from public.games),
  1::bigint,
  'Le cache des jeux est lisible par tout utilisateur connecté'
);

select is(
  (select matches_count from public.trending_app_games(30, 10) where bgg_id = 9001),
  1::bigint,
  'Les tendances comptent le match sans exposer de données personnelles'
);

select is(
  (select collectors_count from public.trending_app_games(30, 10) where bgg_id = 9001),
  1::bigint,
  'Les tendances comptent les collectionneurs'
);

select * from finish();

rollback;
