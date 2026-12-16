/**
 * Le filtre Fast/Mid/Big a été remplacé par un filtrage sur les métadonnées
 * BoardGameGeek (complexité, âge minimum, durée réelle), combinables entre
 * elles. Voir `src/lib/collection/filters.ts`.
 */

export type CollectionItemSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  year: number | null;
  rating: number | null;
  /** Métadonnées BoardGameGeek servant au filtrage. `null` si non fournies. */
  weight: number | null;
  minAge: number | null;
  playingTime: number | null;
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
  options: CollectionOption[];
};
