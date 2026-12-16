import "server-only";

import { getGame } from "@/lib/bgg";
import type { BggGame } from "@/lib/bgg/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

/** Validity period of the shared game sheet cache. */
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
    type: row.type === "expansion" ? "expansion" : "base",
    year: row.year,
    description: row.description,
    imageUrl: row.image_url,
    thumbnailUrl: row.thumbnail_url,
    rating: row.rating === null ? null : Number(row.rating),
    weight: row.weight === null ? null : Number(row.weight),
    minAge: row.min_age,
    minPlayers: row.min_players,
    maxPlayers: row.max_players,
    playingTime: row.playing_time,
    minPlaytime: row.min_playtime,
    maxPlaytime: row.max_playtime,
    // Expansion links live in their own table; they are not carried by the
    // `games` row.
    expansionLinks: [],
  };
}

/**
 * Writes (or refreshes) a sheet in the shared cache.
 * Requires the service role key; without it, we continue without caching.
 */
export async function cacheGame(game: BggGame): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  const { error } = await admin.from("games").upsert(
    {
      bgg_id: game.bggId,
      name: game.name,
      type: game.type,
      year: game.year,
      description: game.description,
      image_url: game.imageUrl,
      thumbnail_url: game.thumbnailUrl,
      rating: game.rating,
      weight: game.weight,
      min_age: game.minAge,
      min_players: game.minPlayers,
      max_players: game.maxPlayers,
      playing_time: game.playingTime,
      min_playtime: game.minPlaytime,
      max_playtime: game.maxPlaytime,
      cached_at: new Date().toISOString(),
    },
    { onConflict: "bgg_id" },
  );

  if (error) {
    console.error("[MeepleTable] cacheGame:", error.message);
    return;
  }

  await cacheExpansionLinks(game);
}

/**
 * Stores expansion ↔ base game links.
 *
 * BGG returns the same link type in both directions: we therefore orient the
 * relation from the current sheet's type. Caching both directions makes the
 * link independent of import order — whether we encounter the expansion or
 * its base game first, the link eventually exists.
 */
async function cacheExpansionLinks(game: BggGame): Promise<void> {
  if (game.expansionLinks.length === 0) return;

  const admin = createAdminClient();
  if (!admin) return;

  const rows = game.expansionLinks
    .filter((linked) => linked !== game.bggId)
    .map((linked) =>
      game.type === "expansion"
        ? { expansion_bgg_id: game.bggId, base_bgg_id: linked }
        : { expansion_bgg_id: linked, base_bgg_id: game.bggId },
    );

  if (rows.length === 0) return;

  const { error } = await admin
    .from("game_expansions")
    .upsert(rows, { onConflict: "expansion_bgg_id,base_bgg_id", ignoreDuplicates: true });

  if (error) {
    // Non-blocking: the game remains usable, only the link is missing.
    console.error("[MeepleTable] cacheExpansionLinks:", error.message);
  }
}

/**
 * Reads the cached sheet if it is fresh, otherwise queries BGG and updates the
 * cache.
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
