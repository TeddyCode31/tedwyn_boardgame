import { drawablePool, NO_FILTERS, type GameFilters } from "@/lib/collection/filters";
import type { CollectionGameForMatch } from "@/lib/tournaments/types";

export type RandomSource = () => number;

/** Choisit un élément au hasard (ou null si la liste est vide). */
export function pickOne<T>(
  items: readonly T[],
  random: RandomSource = Math.random,
): T | null {
  if (items.length === 0) return null;
  const index = Math.min(Math.floor(random() * items.length), items.length - 1);
  return items[index] ?? null;
}

/**
 * Tire un jeu au sort parmi ceux qui satisfont les critères actifs.
 *
 * Le pool est calculé par `drawablePool`, le même prédicat que la grille de
 * collection : il est donc impossible que le tirage propose un jeu que les
 * filtres viennent d'exclure. Les extensions en sont écartées d'office.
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
 * Tire les réglages au hasard :
 * - booléen : 50/50 « Oui » / « Non » ;
 * - choix : équiprobable parmi les valeurs proposées.
 *
 * Les extensions font exception : elles sont proposées dans l'écran de match
 * mais jamais sélectionnées automatiquement. On joue par défaut sans elles, et
 * c'est aux joueurs de les cocher.
 */
export function drawSettings(
  options: readonly DrawableOption[],
  random: RandomSource = Math.random,
): Record<string, string> {
  const settings: Record<string, string> = {};

  for (const option of options) {
    if (option.source === "expansion") {
      settings[option.label] = "Non";
      continue;
    }

    if (option.kind === "boolean") {
      settings[option.label] = random() < 0.5 ? "Non" : "Oui";
      continue;
    }

    const choice = pickOne(option.choices, random);
    if (choice !== null) settings[option.label] = choice;
  }

  return settings;
}
