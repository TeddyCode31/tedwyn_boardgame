import { z } from "zod";

/** Résultat de recherche BoardGameGeek. */
export const bggSearchResultSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  year: z.number().int().nullable(),
});

export type BggSearchResult = z.infer<typeof bggSearchResultSchema>;

/** Type d'une fiche BoardGameGeek : jeu de base ou extension. */
export const bggGameTypeSchema = z.enum(["base", "expansion"]);

export type BggGameType = z.infer<typeof bggGameTypeSchema>;

/** Fiche complète d'un jeu BoardGameGeek. */
export const bggGameSchema = z.object({
  bggId: z.number().int().positive(),
  name: z.string().min(1),
  type: bggGameTypeSchema,
  year: z.number().int().nullable(),
  description: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  thumbnailUrl: z.string().url().nullable(),
  rating: z.number().min(0).max(10).nullable(),
  /** Complexité moyenne BGG, de 1 à 5. `null` si le jeu n'est pas encore noté. */
  weight: z.number().min(1).max(5).nullable(),
  minAge: z.number().int().positive().nullable(),
  minPlayers: z.number().int().positive().nullable(),
  maxPlayers: z.number().int().positive().nullable(),
  playingTime: z.number().int().positive().nullable(),
  minPlaytime: z.number().int().positive().nullable(),
  maxPlaytime: z.number().int().positive().nullable(),
  /**
   * Identifiants BGG liés par une relation d'extension, dans le sens que BGG
   * a renvoyé : les jeux de base si cette fiche est une extension, ses
   * extensions si c'est un jeu de base. Voir `parseThingXml`.
   */
  expansionLinks: z.array(z.number().int().positive()),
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
