/**
 * Filtrage des jeux — source unique de vérité.
 *
 * Le même prédicat sert à la grille de collection, au sélecteur de jeu d'un
 * match et au tirage au sort. C'est volontaire : auparavant le filtre de durée
 * était réimplémenté à trois endroits, et le tirage au sort pouvait proposer un
 * jeu que la grille venait d'exclure.
 *
 * Critères combinés (ET) : chaque fourchette active doit être satisfaite.
 */

export type FilterKey = "weight" | "minAge" | "playingTime";

export type Range = { min: number; max: number };

export type GameFilters = {
  /** Complexité BoardGameGeek, de 1 à 5. */
  weight?: Range;
  /** Âge minimum recommandé. */
  minAge?: Range;
  /** Durée de partie en minutes. */
  playingTime?: Range;
  /**
   * Comportement face aux jeux dont BoardGameGeek ne fournit pas la donnée
   * filtrée (fiche non notée, ajout manuel). `true` par défaut : on préfère
   * montrer un jeu sans métadonnée plutôt que de le faire disparaître
   * silencieusement.
   */
  includeMissingMetadata: boolean;
};

/** Bornes des curseurs, et valeurs par défaut d'une fourchette inactive. */
export const FILTER_BOUNDS: Record<FilterKey, Range> = {
  weight: { min: 1, max: 5 },
  minAge: { min: 4, max: 18 },
  playingTime: { min: 5, max: 240 },
};

export const FILTER_LABELS: Record<FilterKey, string> = {
  weight: "Complexité",
  minAge: "Âge minimum",
  playingTime: "Durée",
};

/** Ce qu'il faut connaître d'un jeu pour le filtrer. */
export type FilterableGame = {
  weight: number | null;
  minAge: number | null;
  playingTime: number | null;
  isExpansion: boolean;
};

export const NO_FILTERS: GameFilters = { includeMissingMetadata: true };

export function hasActiveFilters(filters: GameFilters): boolean {
  return (
    filters.weight !== undefined ||
    filters.minAge !== undefined ||
    filters.playingTime !== undefined
  );
}

function withinRange(value: number | null, range: Range | undefined, filters: GameFilters) {
  if (!range) return true;
  if (value === null) return filters.includeMissingMetadata;
  return value >= range.min && value <= range.max;
}

/** Un jeu satisfait-il tous les critères actifs ? */
export function matchesFilters(game: FilterableGame, filters: GameFilters): boolean {
  return (
    withinRange(game.weight, filters.weight, filters) &&
    withinRange(game.minAge, filters.minAge, filters) &&
    withinRange(game.playingTime, filters.playingTime, filters)
  );
}

/**
 * Un jeu peut-il sortir d'un tirage au sort ?
 *
 * Une extension ne se joue pas seule : elle n'est jamais tirée, quels que
 * soient les filtres actifs.
 */
export function isDrawable(game: FilterableGame): boolean {
  return !game.isExpansion;
}

/** Filtre une liste pour le tirage au sort : critères actifs + jouabilité. */
export function drawablePool<T extends FilterableGame>(
  games: readonly T[],
  filters: GameFilters,
): T[] {
  return games.filter((game) => isDrawable(game) && matchesFilters(game, filters));
}

// ------------------------------------------------------------------
// Sérialisation dans l'URL (la grille reste un Server Component)
// ------------------------------------------------------------------

type RawParams = Record<string, string | string[] | undefined>;

function parseRange(raw: string | string[] | undefined, key: FilterKey): Range | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;

  const [rawMin, rawMax] = value.split("-");
  const min = Number(rawMin);
  const max = Number(rawMax);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) return undefined;

  const bounds = FILTER_BOUNDS[key];
  return {
    min: Math.max(min, bounds.min),
    max: Math.min(max, bounds.max),
  };
}

export function parseFilters(params: RawParams): GameFilters {
  return {
    weight: parseRange(params.weight, "weight"),
    minAge: parseRange(params.age, "minAge"),
    playingTime: parseRange(params.time, "playingTime"),
    // `sansdonnees=0` masque explicitement les jeux sans métadonnée BGG.
    includeMissingMetadata: params.sansdonnees !== "0",
  };
}

export function serializeFilters(filters: GameFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.weight) params.set("weight", `${filters.weight.min}-${filters.weight.max}`);
  if (filters.minAge) params.set("age", `${filters.minAge.min}-${filters.minAge.max}`);
  if (filters.playingTime) {
    params.set("time", `${filters.playingTime.min}-${filters.playingTime.max}`);
  }
  if (!filters.includeMissingMetadata) params.set("sansdonnees", "0");
  return params;
}
