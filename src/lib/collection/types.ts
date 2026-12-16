/**
 * The Fast/Mid/Big filter has been replaced by filtering on BoardGameGeek
 * metadata (complexity, minimum age, playing time), combined with each other.
 * See `src/lib/collection/filters.ts`.
 */

export type CollectionItemSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  year: number | null;
  rating: number | null;
  /** BoardGameGeek metadata used for filtering. `null` when missing. */
  weight: number | null;
  minAge: number | null;
  playingTime: number | null;
  bggId: number | null;
  isCustom: boolean;
  /**
   * Sheet marked as an "expansion" by BoardGameGeek. An expansion remains a
   * collection item in its own right (we know we own it), but it is not shown
   * as a standalone game and is never drawn at random.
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
  options: CollectionOption[];
};
