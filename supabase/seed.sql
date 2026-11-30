-- ==================================================================
-- MeepleTable — données de départ (facultatif)
-- ==================================================================
-- Ce seed ajoute la collection de la v1 (saisie à la main, sans BGG)
-- et ses réglages connus au PREMIER utilisateur créé dans auth.users.
--
-- Utilisation :
--   - Supabase CLI : `supabase db reset` (rejoue migrations + seed)
--   - ou collez ce fichier dans le SQL Editor APRÈS avoir créé votre compte.
--
-- Sans utilisateur, le script ne fait rien et affiche un avis.

do $$
declare
  v_user uuid;
  v_item uuid;

  -- (nom, durée, image facultative)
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
  v_duration public.game_duration;
begin
  select id into v_user
  from auth.users
  order by created_at asc
  limit 1;

  if v_user is null then
    raise notice 'Aucun utilisateur : créez un compte puis relancez le seed.';
    return;
  end if;

  foreach v_game slice 1 in array v_games loop
    v_name := v_game[1];
    v_duration := v_game[2]::public.game_duration;

    select id into v_item
    from public.collection_items
    where user_id = v_user
      and custom_name = v_name
    limit 1;

    if v_item is null then
      insert into public.collection_items (user_id, custom_name, duration)
      values (v_user, v_name, v_duration)
      returning id into v_item;
    end if;

    -- Everdell
    if v_name = 'Everdell' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Extension principale') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values
          (v_item, 'Extension principale', 'choice', array['Jeu de base', 'Spirecrest', 'Pearlbrook'], 0),
          (v_item, 'Bellfaire', 'boolean', null, 1),
          (v_item, 'Cartes légendaires', 'boolean', null, 2),
          (v_item, 'Pouvoir héroïque', 'boolean', null, 3),
          (v_item, 'Cartes carnaval', 'boolean', null, 4);
      end if;
    end if;

    -- Harmonies
    if v_name = 'Harmonies' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Plateau') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values (v_item, 'Plateau', 'choice', array['Eau', 'Terre'], 0);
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
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Paquet') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values
          (v_item, 'Paquet', 'choice', array['1', '2'], 0),
          (v_item, 'Protection de la nature', 'boolean', null, 1);
      end if;
    end if;

    -- Lueur
    if v_name = 'Lueur' then
      if not exists (select 1 from public.game_options where collection_item_id = v_item and label = 'Plateau') then
        insert into public.game_options (collection_item_id, label, kind, choices, position)
        values (v_item, 'Plateau', 'choice', array['Terre', 'Mer'], 0);
      end if;
    end if;
  end loop;

  raise notice 'Collection de démonstration ajoutée pour l''utilisateur %.', v_user;
end;
$$;
