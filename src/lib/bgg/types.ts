import { z } from "zod";

/** Résultat de recherche BoardGameGeek. */
export const bggSearchResultSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  year: z.number().int().nullable(),
});

export type BggSearchResult = z.infer<typeof bggSearchResultSchema>;

/** Fiche complète d'un jeu BoardGameGeek. */
export const bggGameSchema = z.object({
  bggId: z.number().int().positive(),
  name: z.string().min(1),
  year: z.number().int().nullable(),
  description: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  thumbnailUrl: z.string().url().nullable(),
  rating: z.number().min(0).max(10).nullable(),
  minPlayers: z.number().int().positive().nullable(),
  maxPlayers: z.number().int().positive().nullable(),
  playingTime: z.number().int().positive().nullable(),
});

export type BggGame = z.infer<typeof bggGameSchema>;

/** Élément de la liste « hot » BoardGameGeek. */
export const bggHotItemSchema = z.object({
  bggId: z.number().int().positive(),
  rank: z.number().int().positive(),
  name: z.string().min(1),
  year: z.number().int().nullable(),
  thumbnailUrl: z.string().url().nullable(),
});

export type BggHotItem = z.infer<typeof bggHotItemSchema>;

/**
 * Interface du client BGG : permet de mocker facilement l'API
 * dans les tests et les pages.
 */
export interface BggClient {
  isConfigured(): boolean;
  searchGames(query: string, limit?: number): Promise<BggSearchResult[]>;
  getGame(bggId: number): Promise<BggGame>;
  getHot(limit?: number): Promise<BggHotItem[]>;
}
