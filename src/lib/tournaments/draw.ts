import { drawablePool, NO_FILTERS, type GameFilters } from "@/lib/collection/filters";
import type { CollectionGameForMatch } from "@/lib/tournaments/types";

export type RandomSource = () => number;

/** Picks a random item (or null when the list is empty). */
export function pickOne<T>(
  items: readonly T[],
  random: RandomSource = Math.random,
): T | null {
  if (items.length === 0) return null;
  const index = Math.min(Math.floor(random() * items.length), items.length - 1);
  return items[index] ?? null;
}

/**
 * Draws a game at random from those satisfying the active criteria.
 *
 * The pool is computed by `drawablePool`, the same predicate as the collection
 * grid: the draw therefore cannot offer a game the filters have just excluded.
 * Expansions are excluded by default.
 */
export function drawGame(
  games: readonly CollectionGameForMatch[],
  filters: GameFilters = NO_FILTERS,
  random: RandomSource = Math.random,
): CollectionGameForMatch | null {
  return pickOne(drawablePool(games, filters), random);
}

export type DrawableOption = {
  label: string;
  kind: "boolean" | "choice";
  choices: string[];
  source?: "option" | "expansion";
};

/**
 * Draws settings at random:
 * - boolean: 50/50 "Yes" / "No";
 * - choice: equally likely among the proposed values.
 *
 * Expansions are the exception: they are offered on the match screen but never
 * selected automatically. We play without them by default, and players have to
 * tick them.
 */
export function drawSettings(
  options: readonly DrawableOption[],
  random: RandomSource = Math.random,
): Record<string, string> {
  const settings: Record<string, string> = {};

  for (const option of options) {
    if (option.source === "expansion") {
      settings[option.label] = "No";
      continue;
    }

    if (option.kind === "boolean") {
      settings[option.label] = random() < 0.5 ? "No" : "Yes";
      continue;
    }

    const choice = pickOne(option.choices, random);
    if (choice !== null) settings[option.label] = choice;
  }

  return settings;
}
