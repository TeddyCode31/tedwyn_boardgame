import type { TournamentMatch, TournamentPlayer } from "@/lib/tournaments/types";

export type Standing = {
  playerId: string;
  displayName: string;
  position: number;
  wins: number;
  draws: number;
  played: number;
  /** Pourcentage de victoires sur les parties terminées (0–100). */
  winRate: number;
  currentStreak: number;
  bestStreak: number;
};

export type GameBreakdownRow = {
  gameKey: string;
  gameName: string;
  total: number;
  draws: number;
  winsByPlayer: Record<string, number>;
};

export function finishedMatches(matches: TournamentMatch[]): TournamentMatch[] {
  return matches.filter((match) => match.isFinished);
}

function chronological(matches: TournamentMatch[]): TournamentMatch[] {
  return [...matches].sort(
    (a, b) =>
      a.playedAt.localeCompare(b.playedAt) || a.createdAt.localeCompare(b.createdAt),
  );
}

function computeStreaks(
  players: TournamentPlayer[],
  matches: TournamentMatch[],
): Map<string, { current: number; best: number }> {
  const streaks = new Map(players.map((player) => [player.id, { current: 0, best: 0 }]));

  for (const match of chronological(matches)) {
    for (const player of players) {
      const streak = streaks.get(player.id);
      if (!streak) continue;

      if (match.winnerPlayerId === player.id) {
        streak.current += 1;
        streak.best = Math.max(streak.best, streak.current);
      } else {
        streak.current = 0;
      }
    }
  }

  return streaks;
}

function roundRate(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Classement : victoires, égalités, pourcentage et séries.
 * Seules les parties terminées comptent.
 */
export function computeStandings(
  players: TournamentPlayer[],
  matches: TournamentMatch[],
): Standing[] {
  const played = finishedMatches(matches);
  const wins = new Map(players.map((player) => [player.id, 0]));
  let draws = 0;

  for (const match of played) {
    if (match.winnerPlayerId) {
      wins.set(match.winnerPlayerId, (wins.get(match.winnerPlayerId) ?? 0) + 1);
    } else {
      draws += 1;
    }
  }

  const streaks = computeStreaks(players, played);

  return players
    .map((player) => {
      const playerWins = wins.get(player.id) ?? 0;
      const streak = streaks.get(player.id) ?? { current: 0, best: 0 };

      return {
        playerId: player.id,
        displayName: player.displayName,
        position: player.position,
        wins: playerWins,
        draws,
        played: played.length,
        winRate: played.length > 0 ? roundRate((playerWins / played.length) * 100) : 0,
        currentStreak: streak.current,
        bestStreak: streak.best,
      };
    })
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || a.position - b.position);
}

export function gameKeyOf(match: TournamentMatch): string {
  return match.gameBggId !== null
    ? `bgg:${match.gameBggId}`
    : `name:${match.gameName.trim().toLowerCase()}`;
}

/** Victoires par jeu et par joueur (matrice jeu × joueur). */
export function computeGameBreakdown(
  players: TournamentPlayer[],
  matches: TournamentMatch[],
): GameBreakdownRow[] {
  const rows = new Map<string, GameBreakdownRow>();

  for (const match of finishedMatches(matches)) {
    const key = gameKeyOf(match);
    const row = rows.get(key) ?? {
      gameKey: key,
      gameName: match.gameName,
      total: 0,
      draws: 0,
      winsByPlayer: Object.fromEntries(players.map((player) => [player.id, 0])),
    };

    row.total += 1;

    if (match.winnerPlayerId) {
      row.winsByPlayer[match.winnerPlayerId] =
        (row.winsByPlayer[match.winnerPlayerId] ?? 0) + 1;
    } else {
      row.draws += 1;
    }

    rows.set(key, row);
  }

  return [...rows.values()].sort(
    (a, b) => b.total - a.total || a.gameName.localeCompare(b.gameName, "fr"),
  );
}

/** Jeu le plus joué du tournoi, ou null. */
export function mostPlayedGame(rows: GameBreakdownRow[]): GameBreakdownRow | null {
  return rows.length > 0 ? rows[0] : null;
}

/** Jeu où chaque joueur a le plus de victoires. */
export function favouriteGamesByPlayer(
  players: TournamentPlayer[],
  matches: TournamentMatch[],
): Map<string, { gameName: string; wins: number } | null> {
  const rows = computeGameBreakdown(players, matches);
  const result = new Map<string, { gameName: string; wins: number } | null>();

  for (const player of players) {
    let best: { gameName: string; wins: number } | null = null;

    for (const row of rows) {
      const wins = row.winsByPlayer[player.id] ?? 0;
      if (wins > 0 && (best === null || wins > best.wins)) {
        best = { gameName: row.gameName, wins };
      }
    }

    result.set(player.id, best);
  }

  return result;
}

/** Vainqueur(s) du tournoi : meilleur nombre de victoires (> 0). */
export function tournamentWinners(standings: Standing[]): Standing[] {
  const best = standings[0]?.wins ?? 0;
  if (best <= 0) return [];
  return standings.filter((standing) => standing.wins === best);
}
