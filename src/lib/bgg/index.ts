import { BggParseError, fetchBggXml, isBggConfigured } from "@/lib/bgg/client";
import { parseHotXml, parseSearchXml, parseThingXml } from "@/lib/bgg/parse";
import type { BggClient, BggGame, BggHotItem, BggSearchResult } from "@/lib/bgg/types";

/** Recherche de jeux par nom (minimum 2 caractères). */
export async function searchGames(query: string, limit = 15): Promise<BggSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const xml = await fetchBggXml("/search", {
    query: trimmed,
    type: "boardgame",
  });

  return parseSearchXml(xml).slice(0, limit);
}

/** Fiche complète d'un jeu. */
export async function getGame(bggId: number): Promise<BggGame> {
  if (!Number.isInteger(bggId) || bggId <= 0) {
    throw new BggParseError("Identifiant de jeu BoardGameGeek invalide.");
  }

  const xml = await fetchBggXml("/thing", {
    id: String(bggId),
    stats: "1",
  });

  const game = parseThingXml(xml);
  if (!game) throw new BggParseError();

  return game;
}

/** Jeux « hot » du moment. Mis en cache une heure côté Next. */
export async function getHot(limit = 20): Promise<BggHotItem[]> {
  const xml = await fetchBggXml("/hot", { type: "boardgame" }, { revalidate: 3600 });
  return parseHotXml(xml).slice(0, limit);
}

/** Implémentation par défaut, mockable dans les tests. */
export const bggClient: BggClient = {
  isConfigured: isBggConfigured,
  searchGames,
  getGame,
  getHot,
};

export {
  BggError,
  BggNotConfiguredError,
  BggParseError,
  isBggConfigured,
} from "@/lib/bgg/client";
export type { BggClient, BggGame, BggHotItem, BggSearchResult } from "@/lib/bgg/types";
