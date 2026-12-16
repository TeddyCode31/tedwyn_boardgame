-- ==================================================================
-- MeepleTable — retrait du filtre de durée Fast/Mid/Big
--
-- Il est remplacé par un filtrage sur les métadonnées BoardGameGeek
-- (complexité, âge minimum, durée réelle), combinables entre elles.
--
-- ÉTAPE 1 sur 2 : on RENOMME la colonne au lieu de la supprimer.
-- La donnée saisie à la main (dix jeux de la collection d'origine) est ainsi
-- conservée le temps de vérifier que les nouveaux filtres conviennent.
-- La suppression définitive fait l'objet d'une migration ultérieure :
--
--   alter table public.collection_items drop column legacy_duration;
--   drop type public.game_duration;
--
-- Migration idempotente.
-- ==================================================================

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'collection_items'
      and column_name = 'duration'
  ) then
    alter table public.collection_items rename column duration to legacy_duration;
  end if;
end
$$;

comment on column public.collection_items.legacy_duration is
  'Ancien filtre Fast/Mid/Big, conservé temporairement. Plus lu par l''application : voir src/lib/collection/filters.ts.';
