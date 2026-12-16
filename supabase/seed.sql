-- ==================================================================
-- MeepleTable — starter data (optional)
-- ==================================================================
-- Adds the v1 collection (entered by hand, without BGG) and its known
-- settings to the FIRST user created in auth.users.
--
-- Usage:
--   - Supabase CLI: `supabase db reset` (replays migrations + seed)
--   - or paste this file into the SQL Editor AFTER creating your account.
--
-- Without a user, the script does nothing and prints a notice.

do $$
declare
  v_user uuid;
  v_item uuid;

  -- (name, legacy duration tag)
  v_games constant text[][] := array[
    ['Everdell', 'big'],
    ['Inis', 'big'],
    ['Living Forest', 'big'],
    ['Les Aventuriers du Rail Europe – Big Cities', 'big'],
    ['Duel : Seigneur des Anneaux', 'mid'],
    ['Harmonies', 'mid'],
    ['Parks', 'mid'],
    ['Lueur', 'mid'],
    ['Sea Salt and Pepper', 'fast'],
    ['Duel pour Cardia', 'fast']
  ];

  v_game text[];
  v_name text;
begin
  select id into v_user
  from auth.users
  order by created_at asc
  limit 1;

  if v_user is null then
    raise notice 'No user found: create an account, then run the seed again.';
    return;
  end if;

  foreach v_game slice 1 in array v_games loop
    v_name := v_game[1];

    select id into v_item
    from public.collection_items
    where user_id = v_user
      and custom_name = v_name
    limit 1;

    if v_item is null then
      insert into public.collection_items (user_id, custom_name)
      values (v_user, v_name)
      returning id into v_item;
    end if;

    -- Everdell
    if v_name = 'Everdell' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Main expansion') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values
          (v_item, 'Main expansion', 'choice', array['Base game', 'Spirecrest', 'Pearlbrook'], 0),
          (v_item, 'Bellfaire', 'boolean', null, 1),
          (v_item, 'Legendary cards', 'boolean', null, 2),
          (v_item, 'Heroic power', 'boolean', null, 3),
          (v_item, 'Carnival cards', 'boolean', null, 4);
      end if;
    end if;

    -- Harmonies
    if v_name = 'Harmonies' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Board') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values (v_item, 'Board', 'choice', array['Water', 'Land'], 0);
      end if;
    end if;

    -- Parks
    if v_name = 'Parks' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Nightfall') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values
          (v_item, 'Nightfall', 'boolean', null, 0),
          (v_item, 'Wildlife', 'boolean', null, 1);
      end if;
    end if;

    -- Duel pour Cardia
    if v_name = 'Duel pour Cardia' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Deck') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values
          (v_item, 'Deck', 'choice', array['1', '2'], 0),
          (v_item, 'Nature protection', 'boolean', null, 1);
      end if;
    end if;

    -- Lueur
    if v_name = 'Lueur' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Board') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values (v_item, 'Board', 'choice', array['Land', 'Sea'], 0);
      end if;
    end if;
  end loop;

  raise notice 'Starter collection added for user %.', v_user;
end;
$$;
