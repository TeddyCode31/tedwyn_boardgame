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
    // Les rattachements d'extensions vivent dans leur propre table ; ils ne
    // sont pas portés par la ligne `games`.
    expansionLinks: [],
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
    console.error("[MeepleTable] cacheGame :", error.message);
    return;
  }

  await cacheExpansionLinks(game);
}

/**
 * Enregistre les rattachements extension ↔ jeu de base.
 *
 * BGG renvoie le même type de lien dans les deux sens : on oriente donc la
 * relation d'après le type de la fiche courante. Mettre les deux sens en cache
 * rend le rattachement indépendant de l'ordre d'import — qu'on rencontre
 * d'abord l'extension ou son jeu de base, le lien finit par exister.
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
    // Non bloquant : le jeu reste utilisable, seul le rattachement manque.
    console.error("[MeepleTable] cacheExpansionLinks :", error.message);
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
