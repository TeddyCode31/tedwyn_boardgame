import { BggParseError, fetchBggXml, isBggConfigured } from "@/lib/bgg/client";
import { parseHotXml, parseSearchXml, parseThingXml } from "@/lib/bgg/parse";
import type { BggClient, BggGame, BggHotItem, BggSearchResult } from "@/lib/bgg/types";

/** Searches games by name (minimum 2 characters). */
export async function searchGames(query: string, limit = 15): Promise<BggSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const xml = await fetchBggXml("/search", {
    query: trimmed,
    type: "boardgame",
  });

  return parseSearchXml(xml).slice(0, limit);
}

/** Full game sheet. */
export async function getGame(bggId: number): Promise<BggGame> {
  if (!Number.isInteger(bggId) || bggId <= 0) {
    throw new BggParseError("Invalid BoardGameGeek game id.");
  }

  const xml = await fetchBggXml("/thing", {
    id: String(bggId),
    stats: "1",
  });

  const game = parseThingXml(xml);
  if (!game) throw new BggParseError();

  return game;
}

/** Current "hot" games. Cached for one hour on the Next side. */
export async function getHot(limit = 20): Promise<BggHotItem[]> {
  const xml = await fetchBggXml("/hot", { type: "boardgame" }, { revalidate: 3600 });
  return parseHotXml(xml).slice(0, limit);
}

/** Default implementation, mockable in tests. */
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
