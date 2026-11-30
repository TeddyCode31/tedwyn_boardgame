import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { GameDuration } from "@/lib/collection/types";
import type {
  CollectionGameForMatch,
  TournamentDetail,
  TournamentHeader,
  TournamentMatch,
  TournamentOverview,
  TournamentPlayer,
  TournamentStatus,
} from "@/lib/tournaments/types";
import { finishedMatches, computeStandings } from "@/lib/tournaments/stats";

type PlayerRow = {
  id: string;
  display_name: string;
  position: number;
  is_owner: boolean;
};

type MatchRow = {
  id: string;
  game_name: string;
  game_bgg_id: number | null;
  collection_item_id: string | null;
  played_at: string;
  winner_player_id: string | null;
  settings: Record<string, unknown> | null;
  is_finished: boolean;
  created_at: string;
};

type TournamentRow = {
  id: string;
  name: string;
  target_games: number;
  status: TournamentStatus;
  created_at: string;
  finished_at: string | null;
  tournament_players?: PlayerRow[] | null;
  matches?: MatchRow[] | null;
};

type CollectionRow = {
  id: string;
  bgg_id: number | null;
  custom_name: string | null;
  duration: GameDuration | null;
  games: { name: string; image_url: string | null; thumbnail_url: string | null } | null;
  game_options?: {
    label: string;
    kind: "boolean" | "choice";
    choices: string[] | null;
    position: number;
  }[];
};

function sanitizeSettings(value: Record<string, unknown> | null): Record<string, string> {
  if (!value) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

function mapPlayer(row: PlayerRow): TournamentPlayer {
  return {
    id: row.id,
    displayName: row.display_name,
    position: row.position,
    isOwner: row.is_owner,
  };
}

function mapMatch(row: MatchRow): TournamentMatch {
  return {
    id: row.id,
    gameName: row.game_name,
    gameBggId: row.game_bgg_id,
    collectionItemId: row.collection_item_id,
    playedAt: row.played_at,
    winnerPlayerId: row.winner_player_id,
    settings: sanitizeSettings(row.settings),
    isFinished: row.is_finished,
    createdAt: row.created_at,
  };
}

function mapHeader(row: TournamentRow): TournamentHeader {
  return {
    id: row.id,
    name: row.name,
    targetGames: row.target_games,
    status: row.status,
    createdAt: row.created_at,
    finishedAt: row.finished_at,
  };
}

function mapDetail(row: TournamentRow): TournamentDetail {
  const players = (row.tournament_players ?? [])
    .map(mapPlayer)
    .sort((a, b) => a.position - b.position);

  const matches = (row.matches ?? [])
    .map(mapMatch)
    .sort(
      (a, b) =>
        b.playedAt.localeCompare(a.playedAt) || b.createdAt.localeCompare(a.createdAt),
    );

  return { ...mapHeader(row), players, matches };
}

const DETAIL_SELECT =
  "id, name, target_games, status, created_at, finished_at, tournament_players(id, display_name, position, is_owner), matches(id, game_name, game_bgg_id, collection_item_id, played_at, winner_player_id, settings, is_finished, created_at)";

export async function getTournament(id: string): Promise<TournamentDetail | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("tournaments")
    .select(DETAIL_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[MeepleTable] getTournament :", error.message);
    return null;
  }

  if (!data) return null;
  return mapDetail(data as unknown as TournamentRow);
}

export async function listTournaments(): Promise<TournamentOverview[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("tournaments")
    .select(DETAIL_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[MeepleTable] listTournaments :", error.message);
    return [];
  }

  return ((data ?? []) as unknown as TournamentRow[]).map((row) => {
    const detail = mapDetail(row);
    const standings = computeStandings(detail.players, detail.matches);
    const leaders = standings.filter(
      (standing) => standing.wins > 0 && standing.wins === standings[0]?.wins,
    );

    return {
      ...mapHeader(row),
      playerCount: detail.players.length,
      playedCount: finishedMatches(detail.matches).length,
      leaderNames: leaders.map((leader) => leader.displayName),
    };
  });
}

export async function listCollectionGamesForMatch(): Promise<CollectionGameForMatch[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("collection_items")
    .select(
      "id, bgg_id, custom_name, duration, games(name, image_url, thumbnail_url), game_options(label, kind, choices, position)",
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[MeepleTable] listCollectionGamesForMatch :", error.message);
    return [];
  }

  return ((data ?? []) as unknown as CollectionRow[]).map((row) => ({
    id: row.id,
    name: row.custom_name ?? row.games?.name ?? "Jeu sans nom",
    imageUrl: row.games?.image_url ?? row.games?.thumbnail_url ?? null,
    duration: row.duration,
    bggId: row.bgg_id,
    options: [...(row.game_options ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((option) => ({
        label: option.label,
        kind: option.kind,
        choices: option.choices ?? [],
      })),
  }));
}
