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
    .min(1, "Le nom du tournoi est obligatoire.")
    .max(120, "Le nom du tournoi est trop long."),
  targetGames: z
    .number()
    .int("Le nombre de parties doit être un entier.")
    .min(1, "Il faut au moins une partie.")
    .max(200, "Le tournoi ne peut pas dépasser 200 parties."),
  playerNames: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Chaque joueur doit avoir un nom.")
        .max(40, "Le nom d'un joueur est trop long."),
    )
    .min(2, "Un tournoi compte au moins deux joueurs.")
    .max(8, "Un tournoi compte au plus huit joueurs."),
});

const settingsSchema = z.record(z.string().max(60), z.string().max(120));

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "La date est invalide.");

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
    return { error: "Supabase n'est pas configuré sur cette installation." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vous devez être connecté pour gérer un tournoi." };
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

/** Crée un tournoi et ses joueurs (fonction SQL transactionnelle). */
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
      error: parsed.error.issues[0]?.message ?? "Le tournoi est invalide.",
    };
  }

  const { data, error } = await context.supabase.rpc("create_tournament", {
    p_name: parsed.data.name,
    p_target_games: parsed.data.targetGames,
    p_player_names: parsed.data.playerNames,
  });

  if (error || !data) {
    console.error("[MeepleTable] createTournament :", error?.message);
    return { ok: false, error: "Impossible de créer le tournoi. Réessayez." };
  }

  revalidatePath("/tournaments");
  revalidatePath("/");
  return { ok: true, id: data };
}

/**
 * Crée un match. Sans vainqueur, le match reste « en cours » ;
 * avec un vainqueur, il est enregistré comme terminé (rattrapage).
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
      error: parsed.error.issues[0]?.message ?? "Le match est invalide.",
    };
  }

  const { data: item, error: itemError } = await context.supabase
    .from("collection_items")
    .select("id, bgg_id, custom_name, games(name)")
    .eq("id", parsed.data.collectionItemId)
    .maybeSingle();

  if (itemError || !item) {
    return { ok: false, error: "Ce jeu n'est pas dans votre collection." };
  }

  const gameName =
    item.custom_name ?? (item.games as { name: string } | null)?.name ?? "Jeu sans nom";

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
    console.error("[MeepleTable] createMatch :", error?.message);
    return { ok: false, error: "Impossible de lancer ce match." };
  }

  revalidateTournament(parsed.data.tournamentId);
  return { ok: true, id: data.id };
}

/** Clôt un match en désignant le vainqueur (null = égalité). */
export async function finishMatch(
  matchId: string,
  winnerPlayerId: string | null,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(matchId);
  if (!parsedId.success) return { ok: false, error: "Match introuvable." };

  const { data: match, error: matchError } = await context.supabase
    .from("matches")
    .select("id, tournament_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (matchError || !match) return { ok: false, error: "Match introuvable." };

  if (winnerPlayerId !== null) {
    const { data: player } = await context.supabase
      .from("tournament_players")
      .select("id")
      .eq("id", winnerPlayerId)
      .eq("tournament_id", match.tournament_id)
      .maybeSingle();

    if (!player) {
      return { ok: false, error: "Ce joueur ne participe pas à ce tournoi." };
    }
  }

  const { error } = await context.supabase
    .from("matches")
    .update({ winner_player_id: winnerPlayerId, is_finished: true })
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] finishMatch :", error.message);
    return { ok: false, error: "Impossible d'enregistrer le résultat." };
  }

  revalidateTournament(match.tournament_id);
  return { ok: true };
}

/** Corrige un match : jeu, date, réglages, vainqueur, état. */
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
    return { ok: false, error: "Les modifications sont invalides." };
  }

  const { data: match, error: matchError } = await context.supabase
    .from("matches")
    .select("id, tournament_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (matchError || !match) return { ok: false, error: "Match introuvable." };

  if (parsedPatch.data.winnerPlayerId) {
    const { data: player } = await context.supabase
      .from("tournament_players")
      .select("id")
      .eq("id", parsedPatch.data.winnerPlayerId)
      .eq("tournament_id", match.tournament_id)
      .maybeSingle();

    if (!player) {
      return { ok: false, error: "Ce joueur ne participe pas à ce tournoi." };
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
    console.error("[MeepleTable] updateMatch :", error.message);
    return { ok: false, error: "Impossible de corriger ce match." };
  }

  revalidateTournament(match.tournament_id);
  return { ok: true };
}

/** Supprime un match (correction d'erreur). */
export async function deleteMatch(matchId: string): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(matchId);
  if (!parsedId.success) return { ok: false, error: "Match introuvable." };

  const { data: match, error: matchError } = await context.supabase
    .from("matches")
    .select("id, tournament_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (matchError || !match) return { ok: false, error: "Match introuvable." };

  const { error } = await context.supabase
    .from("matches")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] deleteMatch :", error.message);
    return { ok: false, error: "Impossible de supprimer ce match." };
  }

  revalidateTournament(match.tournament_id);
  return { ok: true };
}

/** Clôture le tournoi : lecture seule, vainqueur figé. */
export async function closeTournament(
  tournamentId: string,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsed = matchIdSchema.safeParse(tournamentId);
  if (!parsed.success) return { ok: false, error: "Tournoi introuvable." };

  const { error } = await context.supabase
    .from("tournaments")
    .update({ status: "finished", finished_at: new Date().toISOString() })
    .eq("id", parsed.data);

  if (error) {
    console.error("[MeepleTable] closeTournament :", error.message);
    return { ok: false, error: "Impossible de clôturer le tournoi." };
  }

  revalidateTournament(parsed.data);
  return { ok: true };
}

/**
 * Supprime définitivement un tournoi.
 *
 * Les joueurs et les matchs disparaissent avec lui via les contraintes
 * `on delete cascade` du schéma ; la collection de l'utilisateur n'est pas
 * reliée aux tournois et n'est donc jamais touchée.
 *
 * Le filtre `owner_id` est redondant avec la RLS : il est là pour qu'une
 * régression de politique ne se transforme pas silencieusement en suppression
 * du tournoi d'un autre utilisateur.
 */
export async function deleteTournament(
  tournamentId: string,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(tournamentId);
  if (!parsedId.success) return { ok: false, error: "Tournoi introuvable." };

  const { data, error } = await context.supabase
    .from("tournaments")
    .delete()
    .eq("id", parsedId.data)
    .eq("owner_id", context.userId)
    .select("id");

  if (error) {
    console.error("[MeepleTable] deleteTournament :", error.message);
    return { ok: false, error: "Impossible de supprimer ce tournoi." };
  }

  if (!data || data.length === 0) {
    return { ok: false, error: "Tournoi introuvable." };
  }

  revalidatePath("/tournaments");
  revalidatePath("/");
  return { ok: true };
}

/** Prolonge un tournoi en augmentant le nombre de parties cible. */
export async function extendTournament(
  tournamentId: string,
  targetGames: number,
): Promise<TournamentActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = matchIdSchema.safeParse(tournamentId);
  const parsedTarget = z.number().int().min(1).max(200).safeParse(targetGames);

  if (!parsedId.success || !parsedTarget.success) {
    return { ok: false, error: "Le nombre de parties est invalide." };
  }

  const { error } = await context.supabase
    .from("tournaments")
    .update({ target_games: parsedTarget.data, status: "active", finished_at: null })
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] extendTournament :", error.message);
    return { ok: false, error: "Impossible de prolonger le tournoi." };
  }

  revalidateTournament(parsedId.data);
  return { ok: true };
}
