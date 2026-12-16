import { describe, expect, it } from "vitest";
import { drawGame, drawSettings, pickOne } from "@/lib/tournaments/draw";
import {
  computeGameBreakdown,
  computeStandings,
  favouriteGamesByPlayer,
  mostPlayedGame,
  tournamentWinners,
} from "@/lib/tournaments/stats";
import type { TournamentMatch, TournamentPlayer } from "@/lib/tournaments/types";
import type { CollectionGameForMatch } from "@/lib/tournaments/types";

const players: TournamentPlayer[] = [
  { id: "p1", displayName: "Tedwyn", position: 1, isOwner: true },
  { id: "p2", displayName: "Emmalyn", position: 2, isOwner: false },
];

function match(overrides: Partial<TournamentMatch>): TournamentMatch {
  return {
    id: crypto.randomUUID(),
    gameName: "Harmonies",
    gameBggId: 1,
    collectionItemId: null,
    playedAt: "2026-01-01",
    winnerPlayerId: null,
    settings: {},
    isFinished: true,
    createdAt: "2026-01-01T10:00:00Z",
    ...overrides,
  };
}

const matches: TournamentMatch[] = [
  match({ playedAt: "2026-01-01", winnerPlayerId: "p1" }),
  match({ playedAt: "2026-01-02", winnerPlayerId: "p2" }),
  match({
    playedAt: "2026-01-03",
    gameName: "Parks",
    gameBggId: 2,
    winnerPlayerId: null,
  }),
  match({
    playedAt: "2026-01-04",
    winnerPlayerId: "p1",
    isFinished: false,
  }),
];

describe("computeStandings", () => {
  it("compte les victoires et les égalités sur les parties terminées", () => {
    const standings = computeStandings(players, matches);

    expect(standings.map((s) => [s.playerId, s.wins, s.played, s.draws])).toEqual([
      ["p1", 1, 3, 1],
      ["p2", 1, 3, 1],
    ]);
    expect(standings[0].winRate).toBeCloseTo(33.3, 1);
  });

  it("calcule la série en cours et la meilleure série", () => {
    const standings = computeStandings(players, matches);

    for (const standing of standings) {
      expect(standing.currentStreak).toBe(0);
      expect(standing.bestStreak).toBe(1);
    }
  });

  it("trie par victoires puis par position", () => {
    const standings = computeStandings(players, [
      match({ winnerPlayerId: "p2" }),
      match({ winnerPlayerId: "p2" }),
      match({ winnerPlayerId: "p1" }),
    ]);

    expect(standings[0].playerId).toBe("p2");
    expect(standings[0].wins).toBe(2);
  });
});

describe("computeGameBreakdown", () => {
  it("agrège les victoires par jeu et par joueur", () => {
    const rows = computeGameBreakdown(players, matches);

    expect(rows).toHaveLength(2);
    expect(rows[0].gameName).toBe("Harmonies");
    expect(rows[0].total).toBe(2);
    expect(rows[0].winsByPlayer).toEqual({ p1: 1, p2: 1 });

    const parks = rows.find((row) => row.gameName === "Parks");
    expect(parks?.draws).toBe(1);
  });

  it("détermine le jeu le plus joué", () => {
    const rows = computeGameBreakdown(players, matches);
    expect(mostPlayedGame(rows)?.gameName).toBe("Harmonies");
  });

  it("trouve le jeu favori de chaque joueur", () => {
    const favourites = favouriteGamesByPlayer(players, matches);
    expect(favourites.get("p1")).toEqual({ gameName: "Harmonies", wins: 1 });
    expect(favourites.get("p2")).toEqual({ gameName: "Harmonies", wins: 1 });
  });
});

describe("tournamentWinners", () => {
  it("retourne les joueurs à égalité en tête", () => {
    const standings = computeStandings(players, matches);
    expect(tournamentWinners(standings).map((s) => s.playerId)).toEqual(["p1", "p2"]);
  });

  it("ne désigne personne sans victoire", () => {
    expect(tournamentWinners(computeStandings(players, []))).toEqual([]);
  });
});

const games: CollectionGameForMatch[] = [
  {
    id: "g1",
    name: "Sea Salt and Pepper",
    imageUrl: null,
    bggId: 10,
    weight: 1.2,
    minAge: 8,
    playingTime: 20,
    isExpansion: false,
    options: [],
  },
  {
    id: "g2",
    name: "Harmonies",
    imageUrl: null,
    bggId: 11,
    weight: 2.4,
    minAge: 10,
    playingTime: 45,
    isExpansion: false,
    options: [],
  },
  {
    id: "g3",
    name: "Everdell",
    imageUrl: null,
    bggId: 12,
    weight: 3.8,
    minAge: 13,
    playingTime: 90,
    isExpansion: false,
    options: [],
  },
];

describe("pickOne / drawGame", () => {
  it("retourne null sur une liste vide", () => {
    expect(pickOne([])).toBeNull();
    expect(drawGame([])).toBeNull();
  });

  it("respecte les critères actifs", () => {
    const midWeight = { includeMissingMetadata: true, weight: { min: 2, max: 3 } };
    expect(drawGame(games, midWeight, () => 0)?.name).toBe("Harmonies");

    const longGames = { includeMissingMetadata: true, playingTime: { min: 61, max: 240 } };
    expect(drawGame(games, longGames, () => 0.99)?.name).toBe("Everdell");
  });

  it("combine les critères avec un ET", () => {
    // Harmonies satisfait la complexité mais pas la durée : plus rien ne sort.
    const impossible = {
      includeMissingMetadata: true,
      weight: { min: 2, max: 3 },
      playingTime: { min: 61, max: 240 },
    };
    expect(drawGame(games, impossible, () => 0)).toBeNull();
  });

  it("reste dans les bornes même avec random() = 1", () => {
    expect(pickOne(["a", "b", "c"], () => 1)).toBe("c");
  });

  it("ne tire jamais une extension", () => {
    const onlyExpansion = [{ ...games[0], isExpansion: true }];
    expect(drawGame(onlyExpansion, undefined, () => 0)).toBeNull();
  });

  it("garde les jeux sans métadonnée sauf demande contraire", () => {
    const unknown = [{ ...games[0], weight: null }];
    const filters = { includeMissingMetadata: true, weight: { min: 3, max: 5 } };
    expect(drawGame(unknown, filters, () => 0)?.name).toBe("Sea Salt and Pepper");

    const strict = { ...filters, includeMissingMetadata: false };
    expect(drawGame(unknown, strict, () => 0)).toBeNull();
  });
});

describe("drawSettings", () => {
  const options = [
    { label: "Pearlbrook", kind: "boolean" as const, choices: [] },
    { label: "Plateau", kind: "choice" as const, choices: ["Eau", "Terre"] },
  ];

  it("ne sélectionne jamais une extension au hasard", () => {
    const withExpansion = [
      {
        label: "Pearlbrook",
        kind: "boolean" as const,
        choices: [],
        source: "expansion" as const,
      },
    ];

    // Même avec un hasard qui choisirait « Oui » pour un booléen ordinaire,
    // une extension reste décochée : on joue par défaut sans elle.
    expect(drawSettings(withExpansion, () => 0.99)).toEqual({ Pearlbrook: "Non" });
    expect(drawSettings(withExpansion, () => 0)).toEqual({ Pearlbrook: "Non" });
  });

  it("tire un booléen et un choix", () => {
    const values = [0.2, 0.9];
    let index = 0;
    const settings = drawSettings(options, () => values[index++] ?? 0);

    expect(settings).toEqual({ Pearlbrook: "Non", Plateau: "Terre" });
  });

  it("tire « Oui » quand le hasard est au-dessus de 0,5", () => {
    const settings = drawSettings([options[0]], () => 0.8);
    expect(settings.Pearlbrook).toBe("Oui");
  });

  it("ignore un choix sans valeur", () => {
    const settings = drawSettings(
      [{ label: "Vide", kind: "choice", choices: [] }],
      () => 0,
    );
    expect(settings).toEqual({});
  });
});
