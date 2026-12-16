/**
 * Game filtering — single source of truth.
 *
 * The same predicate drives the collection grid, the game picker for a match,
 * and the random draw. This is intentional: the duration filter used to be
 * reimplemented in three places, and the random draw could offer a game the
 * grid had just excluded.
 *
 * Criteria are combined (AND): every active range must pass.
 */

export type FilterKey = "weight" | "minAge" | "playingTime";

export type Range = { min: number; max: number };

export type GameFilters = {
  /** BoardGameGeek complexity, from 1 to 5. */
  weight?: Range;
  /** Recommended minimum age. */
  minAge?: Range;
  /** Playing time in minutes. */
  playingTime?: Range;
  /**
   * Behaviour for games whose filtered value BoardGameGeek does not provide
   * (unrated sheet, manual entry). `true` by default: we prefer showing a game
   * without metadata rather than silently making it disappear.
   */
  includeMissingMetadata: boolean;
};

/** Slider bounds, and default values for an inactive range. */
export const FILTER_BOUNDS: Record<FilterKey, Range> = {
  weight: { min: 1, max: 5 },
  minAge: { min: 4, max: 18 },
  playingTime: { min: 5, max: 240 },
};

export const FILTER_LABELS: Record<FilterKey, string> = {
  weight: "Complexity",
  minAge: "Minimum age",
  playingTime: "Playing time",
};

/** What we need to know about a game to filter it. */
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

/** Does a game satisfy every active criterion? */
export function matchesFilters(game: FilterableGame, filters: GameFilters): boolean {
  return (
    withinRange(game.weight, filters.weight, filters) &&
    withinRange(game.minAge, filters.minAge, filters) &&
    withinRange(game.playingTime, filters.playingTime, filters)
  );
}

/**
 * Can a game be picked by a random draw?
 *
 * An expansion cannot be played on its own: it is never drawn, whatever
 * filters are active.
 */
export function isDrawable(game: FilterableGame): boolean {
  return !game.isExpansion;
}

/** Filters a list for the random draw: active criteria + playability. */
export function drawablePool<T extends FilterableGame>(
  games: readonly T[],
  filters: GameFilters,
): T[] {
  return games.filter((game) => isDrawable(game) && matchesFilters(game, filters));
}

// ------------------------------------------------------------------
// URL serialisation (the grid stays a Server Component)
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
    // `includeMissing=0` explicitly hides games without BGG metadata.
    includeMissingMetadata: params.includeMissing !== "0",
  };
}

export function serializeFilters(filters: GameFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.weight) params.set("weight", `${filters.weight.min}-${filters.weight.max}`);
  if (filters.minAge) params.set("age", `${filters.minAge.min}-${filters.minAge.max}`);
  if (filters.playingTime) {
    params.set("time", `${filters.playingTime.min}-${filters.playingTime.max}`);
  }
  if (!filters.includeMissingMetadata) params.set("includeMissing", "0");
  return params;
}
