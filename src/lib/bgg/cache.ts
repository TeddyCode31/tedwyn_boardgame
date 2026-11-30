import "server-only";

import { getGame } from "@/lib/bgg";
import type { BggGame } from "@/lib/bgg/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

/** Durée de validité du cache partagé des fiches de jeux. */
const CACHE_MAX_AGE_DAYS = 30;

type GameRow = Tables<"games">;

export function isGameCacheFresh(cachedAt: string): boolean {
  const timestamp = new Date(cachedAt).getTime();
  if (!Number.isFinite(timestamp)) return false;
  return Date.now() - timestamp < CACHE_MAX_AGE_DAYS * 24 * 60 * 60 * 1_000;
}

export function gameRowToBggGame(row: GameRow): BggGame {
  return {
    bggId: row.bgg_id,
    name: row.name,
    year: row.year,
    description: row.description,
    imageUrl: row.image_url,
    thumbnailUrl: row.thumbnail_url,
    rating: row.rating === null ? null : Number(row.rating),
    minPlayers: row.min_players,
    maxPlayers: row.max_players,
    playingTime: row.playing_time,
  };
}

/**
 * Écrit (ou rafraîchit) une fiche dans le cache partagé.
 * Nécessite la clé service role ; sans elle, on continue sans cache.
 */
export async function cacheGame(game: BggGame): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  const { error } = await admin.from("games").upsert(
    {
      bgg_id: game.bggId,
      name: game.name,
      year: game.year,
      description: game.description,
      image_url: game.imageUrl,
      thumbnail_url: game.thumbnailUrl,
      rating: game.rating,
      min_players: game.minPlayers,
      max_players: game.maxPlayers,
      playing_time: game.playingTime,
      cached_at: new Date().toISOString(),
    },
    { onConflict: "bgg_id" },
  );

  if (error) {
    console.error("[MeepleTable] cacheGame :", error.message);
  }
}

/**
 * Lit la fiche en cache si elle est fraîche, sinon interroge BGG
 * puis met le cache à jour.
 */
export async function getGameWithCache(bggId: number): Promise<BggGame> {
  const supabase = await createClient();

  if (supabase) {
    const { data } = await supabase
      .from("games")
      .select("*")
      .eq("bgg_id", bggId)
      .maybeSingle();

    if (data && isGameCacheFresh(data.cached_at)) {
      return gameRowToBggGame(data);
    }
  }

  const game = await getGame(bggId);
  await cacheGame(game);
  return game;
}
