-- ==================================================================
-- MeepleTable RLS tests (pgTAP)
-- Run with: supabase test db
--
-- Checks that user B neither sees nor changes user A's data,
-- and that anonymous aggregates remain accessible.
-- ==================================================================

begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

-- ------------------------------------------------------------------
-- Fixture: two users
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
values (9001, 'Test game');

-- ------------------------------------------------------------------
-- Alice creates her collection, a tournament and a match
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
  'Alice only sees her own profile'
);

insert into public.collection_items (id, user_id, bgg_id)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '11111111-1111-1111-1111-111111111111',
  9001
);

insert into public.game_options (collection_item_id, label, kind, choices)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Board',
  'choice',
  array['Water', 'Land']
);

insert into public.tournaments (id, owner_id, name, target_games)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '11111111-1111-1111-1111-111111111111',
  'Alice''s tournament',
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
  'Test game',
  9001,
  'cccccccc-cccc-cccc-cccc-cccccccccccc'
);

select is(
  (select count(*) from public.collection_items),
  1::bigint,
  'Alice sees her collection item'
);

select is(
  (select count(*) from public.game_options),
  1::bigint,
  'Alice sees the settings of her item'
);

select is(
  (select count(*) from public.tournaments),
  1::bigint,
  'Alice sees her tournament'
);

select is(
  (select count(*) from public.matches),
  1::bigint,
  'Alice sees her match'
);

-- ------------------------------------------------------------------
-- Bob sees none of it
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
  'Bob only sees his own profile'
);

select is(
  (select count(*) from public.collection_items),
  0::bigint,
  'Bob cannot see Alice''s collection'
);

select is(
  (select count(*) from public.game_options),
  0::bigint,
  'Bob cannot see Alice''s settings'
);

select is(
  (select count(*) from public.tournaments),
  0::bigint,
  'Bob cannot see Alice''s tournament'
);

select is(
  (select count(*) from public.tournament_players),
  0::bigint,
  'Bob cannot see the players in Alice''s tournament'
);

select is(
  (select count(*) from public.matches),
  0::bigint,
  'Bob cannot see Alice''s matches'
);

select throws_ok(
  $sql$
    insert into public.collection_items (user_id, bgg_id)
    values ('11111111-1111-1111-1111-111111111111', 9001)
  $sql$,
  '42501',
  null,
  'Bob cannot write to Alice''s collection'
);

select throws_ok(
  $sql$
    insert into public.tournaments (owner_id, name, target_games)
    values ('11111111-1111-1111-1111-111111111111', 'Intrusion', 5)
  $sql$,
  '42501',
  null,
  'Bob cannot create a tournament in Alice''s name'
);

-- ------------------------------------------------------------------
-- Shared data and anonymous aggregates
-- ------------------------------------------------------------------
select is(
  (select count(*) from public.games),
  1::bigint,
  'The game cache is readable by any signed-in user'
);

select is(
  (select matches_count from public.trending_app_games(30, 10) where bgg_id = 9001),
  1::bigint,
  'Trends count the match without exposing personal data'
);

select is(
  (select collectors_count from public.trending_app_games(30, 10) where bgg_id = 9001),
  1::bigint,
  'Trends count collectors'
);

select * from finish();

rollback;
