import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/database.types";
import type {
  CollectionItemDetail,
  CollectionItemSummary,
  CollectionOption,
} from "@/lib/collection/types";

type GameJoin = {
  name: string;
  type: string | null;
  year: number | null;
  image_url: string | null;
  thumbnail_url: string | null;
  rating: number | null;
  weight: number | null;
  min_age: number | null;
  description: string | null;
  min_players: number | null;
  max_players: number | null;
  playing_time: number | null;
};

type OptionJoin = {
  id: string;
  label: string;
  kind: Enums<"game_option_kind">;
  choices: string[] | null;
  position: number;
};

type ItemRow = {
  id: string;
  bgg_id: number | null;
  custom_name: string | null;
  custom_image_url: string | null;
  notes: string | null;
  created_at: string;
  games: GameJoin | null;
  game_options?: OptionJoin[] | null;
};

function mapOption(row: OptionJoin): CollectionOption {
  return {
    id: row.id,
    label: row.label,
    kind: row.kind,
    choices: row.choices ?? [],
    position: row.position,
  };
}

function mapSummary(row: ItemRow): CollectionItemSummary {
  const game = row.games;

  return {
    id: row.id,
    name: row.custom_name ?? game?.name ?? "Jeu sans nom",
    imageUrl: row.custom_image_url ?? game?.image_url ?? game?.thumbnail_url ?? null,
    year: game?.year ?? null,
    rating:
      game?.rating === null || game?.rating === undefined ? null : Number(game.rating),
    weight: game?.weight === null || game?.weight === undefined ? null : Number(game.weight),
    minAge: game?.min_age ?? null,
    playingTime: game?.playing_time ?? null,
    bggId: row.bgg_id,
    isCustom: row.bgg_id === null,
    // Un jeu saisi à la main n'a pas de type BGG : il est toujours considéré
    // comme un jeu de base.
    isExpansion: game?.type === "expansion",
    optionCount: row.game_options?.length ?? 0,
    createdAt: row.created_at,
  };
}

export async function listCollectionItems(): Promise<CollectionItemSummary[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("collection_items")
    .select("*, games(*), game_options(id)")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[MeepleTable] listCollectionItems :", error.message);
    return [];
  }

  return ((data ?? []) as unknown as ItemRow[]).map(mapSummary);
}

export async function getCollectionItem(
  id: string,
): Promise<CollectionItemDetail | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("collection_items")
    .select("*, games(*), game_options(*)")
    .eq("id", id)
    .order("position", { referencedTable: "game_options", ascending: true })
    .maybeSingle();

  if (error) {
    console.error("[MeepleTable] getCollectionItem :", error.message);
    return null;
  }

  if (!data) return null;

  const row = data as unknown as ItemRow;
  const game = row.games;

  return {
    ...mapSummary(row),
    notes: row.notes,
    description: game?.description ?? null,
    minPlayers: game?.min_players ?? null,
    maxPlayers: game?.max_players ?? null,
    options: (row.game_options ?? []).map(mapOption),
  };
}
