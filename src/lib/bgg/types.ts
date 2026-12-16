import { z } from "zod";

/** BoardGameGeek search result. */
export const bggSearchResultSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  year: z.number().int().nullable(),
});

export type BggSearchResult = z.infer<typeof bggSearchResultSchema>;

/** BoardGameGeek item type: base game or expansion. */
export const bggGameTypeSchema = z.enum(["base", "expansion"]);

export type BggGameType = z.infer<typeof bggGameTypeSchema>;

/** Full BoardGameGeek game sheet. */
export const bggGameSchema = z.object({
  bggId: z.number().int().positive(),
  name: z.string().min(1),
  type: bggGameTypeSchema,
  year: z.number().int().nullable(),
  description: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  thumbnailUrl: z.string().url().nullable(),
  rating: z.number().min(0).max(10).nullable(),
  /** BGG average complexity, from 1 to 5. `null` when the game has no ratings yet. */
  weight: z.number().min(1).max(5).nullable(),
  minAge: z.number().int().positive().nullable(),
  minPlayers: z.number().int().positive().nullable(),
  maxPlayers: z.number().int().positive().nullable(),
  playingTime: z.number().int().positive().nullable(),
  minPlaytime: z.number().int().positive().nullable(),
  maxPlaytime: z.number().int().positive().nullable(),
  /**
   * BGG ids linked by an expansion relation, in the direction BGG returned:
   * base games when this sheet is an expansion, its expansions when it is a
   * base game. See `parseThingXml`.
   */
  expansionLinks: z.array(z.number().int().positive()),
});

export type BggGame = z.infer<typeof bggGameSchema>;

/** BoardGameGeek "hot" list item. */
export const bggHotItemSchema = z.object({
  bggId: z.number().int().positive(),
  rank: z.number().int().positive(),
  name: z.string().min(1),
  year: z.number().int().nullable(),
  thumbnailUrl: z.string().url().nullable(),
});

export type BggHotItem = z.infer<typeof bggHotItemSchema>;

/**
 * BGG client interface: makes the API easy to mock in tests and pages.
 */
export interface BggClient {
  isConfigured(): boolean;
  searchGames(query: string, limit?: number): Promise<BggSearchResult[]>;
  getGame(bggId: number): Promise<BggGame>;
  getHot(limit?: number): Promise<BggHotItem[]>;
}
