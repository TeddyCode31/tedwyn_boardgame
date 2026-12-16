"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/database.types";

export type TournamentActionResult =
  { ok: true; id?: string } | { ok: false; error: string };

const createTournamentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "The tournament name is required.")
    .max(120, "The tournament name is too long."),
  targetGames: z
    .number()
    .int("The number of matches must be a whole number.")
    .min(1, "At least one match is required.")
    .max(200, "A tournament cannot have more than 200 matches."),
  playerNames: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Every player must have a name.")
        .max(40, "A player's name is too long."),
    )
    .min(2, "A tournament needs at least two players.")
    .max(8, "A tournament can have at most eight players."),
});

const settingsSchema = z.record(z.string().max(60), z.string().max(120));

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "The date is invalid.");

const matchInputSchema = z.object({
  tournamentId: z.string().uuid(),
  collectionItemId: z.string().uuid(),
  settings: settingsSchema.optional(),
  playedAt: dateSchema.optional(),
});

const matchIdSchema = z.string().uuid();

type SupabaseContext = {
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>;
  userId: string;
};

async function getContext(): Promise<SupabaseContext | { error: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured on this installation." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to manage a tournament." };
  }

  return { supabase, userId: user.id };
}

function isContextError(
  context: SupabaseContext | { error: string },
): context is { error: string } {
  return "error" in context;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function revalidateTournament(tournamentId: string) {
  revalidatePath("/tournaments");
  revalidatePath(`/tournaments/${tournamentId}`);
  revalidatePath(`/tournaments/${tournamentId}/stats`);
  revalidatePath("/");
}

/** Creates a tournament and its players (transactional SQL function). */
export async function createTournament(input: {
  name: string;
  targetGames: number;
  playerNames: string[];
}): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsed = createTournamentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "The tournament is invalid.",
    };
  }

  const { data, error } = await context.supabase.rpc("create_tournament", {
    p_name: parsed.data.name,
    p_target_games: parsed.data.targetGames,
    p_player_names: parsed.data.playerNames,
  });

  if (error || !data) {
    console.error("[MeepleTable] createTournament:", error?.message);
    return { ok: false, error: "Could not create the tournament. Please try again." };
  }

  revalidatePath("/tournaments");
  revalidatePath("/");
  return { ok: true, id: data };
}

/**
 * Creates a match. Without a winner it stays "in progress"; with a winner it
 * is saved as finished (catching up on past matches).
 */
export async function createMatch(input: {
  tournamentId: string;
  collectionItemId: string;
  settings?: Record<string, string>;
  playedAt?: string;
}): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsed = matchInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "The match is invalid.",
    };
  }

  const { data: item, error: itemError } = await context.supabase
    .from("collection_items")
    .select("id, bgg_id, custom_name, games(name)")
    .eq("id", parsed.data.collectionItemId)
    .maybeSingle();

  if (itemError || !item) {
    return { ok: false, error: "This game is not in your collection." };
  }

  const gameName =
    item.custom_name ?? (item.games as { name: string } | null)?.name ?? "Unnamed game";

  const { data, error } = await context.supabase
    .from("matches")
    .insert({
      tournament_id: parsed.data.tournamentId,
      collection_item_id: item.id,
      game_name: gameName,
      game_bgg_id: item.bgg_id,
      played_at: parsed.data.playedAt ?? todayISO(),
      settings: parsed.data.settings ?? {},
      winner_player_id: null,
      is_finished: false,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[MeepleTable] createMatch:", error?.message);
    return { ok: false, error: "Could not start this match." };
  }

  revalidateTournament(parsed.data.tournamentId);
  return { ok: true, id: data.id };
}

/** Ends a match by naming the winner (null = draw). */
export async function finishMatch(
  matchId: string,
  winnerPlayerId: string | null,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(matchId);
  if (!parsedId.success) return { ok: false, error: "Match not found." };

  const { data: match, error: matchError } = await context.supabase
    .from("matches")
    .select("id, tournament_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (matchError || !match) return { ok: false, error: "Match not found." };

  if (winnerPlayerId !== null) {
    const { data: player } = await context.supabase
      .from("tournament_players")
      .select("id")
      .eq("id", winnerPlayerId)
      .eq("tournament_id", match.tournament_id)
      .maybeSingle();

    if (!player) {
      return { ok: false, error: "This player is not taking part in this tournament." };
    }
  }

  const { error } = await context.supabase
    .from("matches")
    .update({ winner_player_id: winnerPlayerId, is_finished: true })
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] finishMatch:", error.message);
    return { ok: false, error: "Could not save the result." };
  }

  revalidateTournament(match.tournament_id);
  return { ok: true };
}

/** Corrects a match: date, settings, winner, status. */
export async function updateMatch(
  matchId: string,
  patch: {
    playedAt?: string;
    settings?: Record<string, string>;
    winnerPlayerId?: string | null;
    isFinished?: boolean;
  },
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(matchId);
  const parsedPatch = z
    .object({
      playedAt: dateSchema.optional(),
      settings: settingsSchema.optional(),
      winnerPlayerId: z.string().uuid().nullable().optional(),
      isFinished: z.boolean().optional(),
    })
    .safeParse(patch);

  if (!parsedId.success || !parsedPatch.success) {
    return { ok: false, error: "The changes are invalid." };
  }

  const { data: match, error: matchError } = await context.supabase
    .from("matches")
    .select("id, tournament_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (matchError || !match) return { ok: false, error: "Match not found." };

  if (parsedPatch.data.winnerPlayerId) {
    const { data: player } = await context.supabase
      .from("tournament_players")
      .select("id")
      .eq("id", parsedPatch.data.winnerPlayerId)
      .eq("tournament_id", match.tournament_id)
      .maybeSingle();

    if (!player) {
      return { ok: false, error: "This player is not taking part in this tournament." };
    }
  }

  const update: TablesUpdate<"matches"> = {};
  if (parsedPatch.data.playedAt !== undefined) {
    update.played_at = parsedPatch.data.playedAt;
  }
  if (parsedPatch.data.settings !== undefined) {
    update.settings = parsedPatch.data.settings;
  }
  if (parsedPatch.data.isFinished !== undefined) {
    update.is_finished = parsedPatch.data.isFinished;
  }
  if ("winnerPlayerId" in parsedPatch.data) {
    update.winner_player_id = parsedPatch.data.winnerPlayerId ?? null;
  }

  if (Object.keys(update).length === 0) return { ok: true };

  const { error } = await context.supabase
    .from("matches")
    .update(update)
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] updateMatch:", error.message);
    return { ok: false, error: "Could not update this match." };
  }

  revalidateTournament(match.tournament_id);
  return { ok: true };
}

/** Deletes a match (fixing a mistake). */
export async function deleteMatch(matchId: string): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(matchId);
  if (!parsedId.success) return { ok: false, error: "Match not found." };

  const { data: match, error: matchError } = await context.supabase
    .from("matches")
    .select("id, tournament_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (matchError || !match) return { ok: false, error: "Match not found." };

  const { error } = await context.supabase
    .from("matches")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] deleteMatch:", error.message);
    return { ok: false, error: "Could not delete this match." };
  }

  revalidateTournament(match.tournament_id);
  return { ok: true };
}

/** Closes the tournament: read-only, winner locked in. */
export async function closeTournament(
  tournamentId: string,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsed = matchIdSchema.safeParse(tournamentId);
  if (!parsed.success) return { ok: false, error: "Tournament not found." };

  const { error } = await context.supabase
    .from("tournaments")
    .update({ status: "finished", finished_at: new Date().toISOString() })
    .eq("id", parsed.data);

  if (error) {
    console.error("[MeepleTable] closeTournament:", error.message);
    return { ok: false, error: "Could not close the tournament." };
  }

  revalidateTournament(parsed.data);
  return { ok: true };
}

/**
 * Permanently deletes a tournament.
 *
 * Players and matches disappear with it through the schema's `on delete
 * cascade` constraints; the user's collection is not linked to tournaments
 * and is therefore never touched.
 *
 * The `owner_id` filter is redundant with RLS: it is there so a policy
 * regression cannot silently turn into deleting another user's tournament.
 */
export async function deleteTournament(
  tournamentId: string,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(tournamentId);
  if (!parsedId.success) return { ok: false, error: "Tournament not found." };

  const { data, error } = await context.supabase
    .from("tournaments")
    .delete()
    .eq("id", parsedId.data)
    .eq("owner_id", context.userId)
    .select("id");

  if (error) {
    console.error("[MeepleTable] deleteTournament:", error.message);
    return { ok: false, error: "Could not delete this tournament." };
  }

  if (!data || data.length === 0) {
    return { ok: false, error: "Tournament not found." };
  }

  revalidatePath("/tournaments");
  revalidatePath("/");
  return { ok: true };
}

/** Extends a tournament by increasing the target number of matches. */
export async function extendTournament(
  tournamentId: string,
  targetGames: number,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(tournamentId);
  const parsedTarget = z.number().int().min(1).max(200).safeParse(targetGames);

  if (!parsedId.success || !parsedTarget.success) {
    return { ok: false, error: "The number of matches is invalid." };
  }

  const { error } = await context.supabase
    .from("tournaments")
    .update({ target_games: parsedTarget.data, status: "active", finished_at: null })
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] extendTournament:", error.message);
    return { ok: false, error: "Could not extend the tournament." };
  }

  revalidateTournament(parsedId.data);
  return { ok: true };
}
