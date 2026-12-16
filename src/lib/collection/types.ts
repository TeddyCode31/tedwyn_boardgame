import type { Enums } from "@/lib/supabase/database.types";

export type GameDuration = Enums<"game_duration">;

export const GAME_DURATIONS: GameDuration[] = ["fast", "mid", "big"];

export const DURATION_LABELS: Record<GameDuration, string> = {
  fast: "Rapide",
  mid: "Moyen",
  big: "Long",
};

export const DURATION_DESCRIPTIONS: Record<GameDuration, string> = {
  fast: "Moins de 30 min",
  mid: "30 à 90 min",
  big: "Plus de 90 min",
};

export function durationLabel(duration: GameDuration | null | undefined): string | null {
  return duration ? DURATION_LABELS[duration] : null;
}

export type CollectionItemSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  year: number | null;
  rating: number | null;
  duration: GameDuration | null;
  bggId: number | null;
  isCustom: boolean;
  /**
   * Fiche marquée « extension » par BoardGameGeek. Une extension reste un
   * élément de collection à part entière (on sait qu'on la possède), mais elle
   * n'est pas présentée comme un jeu autonome et n'est jamais tirée au sort.
   */
  isExpansion: boolean;
  optionCount: number;
  createdAt: string;
};

export type CollectionOption = {
  id: string;
  label: string;
  kind: "boolean" | "choice";
  choices: string[];
  position: number;
};

export type CollectionItemDetail = CollectionItemSummary & {
  notes: string | null;
  description: string | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number | null;
  options: CollectionOption[];
};
