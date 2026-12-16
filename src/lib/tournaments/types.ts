import type { GameDuration } from "@/lib/collection/types";

export type TournamentPlayer = {
  id: string;
  displayName: string;
  position: number;
  isOwner: boolean;
};

export type TournamentMatch = {
  id: string;
  gameName: string;
  gameBggId: number | null;
  collectionItemId: string | null;
  playedAt: string;
  winnerPlayerId: string | null;
  settings: Record<string, string>;
  isFinished: boolean;
  createdAt: string;
};

export type TournamentStatus = "active" | "finished";

export type TournamentHeader = {
  id: string;
  name: string;
  targetGames: number;
  status: TournamentStatus;
  createdAt: string;
  finishedAt: string | null;
};

export type TournamentDetail = TournamentHeader & {
  players: TournamentPlayer[];
  matches: TournamentMatch[];
};

export type TournamentOverview = TournamentHeader & {
  playerCount: number;
  playedCount: number;
  leaderNames: string[];
};

export type MatchOptionSource = "option" | "expansion";

export type MatchOption = {
  label: string;
  kind: "boolean" | "choice";
  choices: string[];
  /**
   * `option` : réglage saisi par l'utilisateur sur la fiche du jeu.
   * `expansion` : extension possédée, proposée automatiquement.
   *
   * Les extensions sont proposées mais jamais pré-sélectionnées ni tirées au
   * sort : on joue par défaut sans elles.
   */
  source: MatchOptionSource;
};

export type CollectionGameForMatch = {
  id: string;
  name: string;
  imageUrl: string | null;
  duration: GameDuration | null;
  bggId: number | null;
  options: MatchOption[];
};
