"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BggError } from "@/lib/bgg";
import { getGameWithCache } from "@/lib/bgg/cache";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string };

const durationSchema = z.enum(["fast", "mid", "big"]);

const manualGameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Le nom du jeu est obligatoire.")
    .max(140, "Le nom du jeu est trop long."),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) => value === "" || /^https?:\/\/\S+$/i.test(value),
      "L'adresse de l'image doit commencer par http:// ou https://.",
    )
    .optional(),
  duration: durationSchema.optional(),
  notes: z.string().trim().max(2000, "Les notes sont trop longues.").optional(),
});

const itemPatchSchema = z.object({
  duration: durationSchema.nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

const optionSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, "Le nom du réglage est obligatoire.")
      .max(60, "Le nom du réglage est trop long."),
    kind: z.enum(["boolean", "choice"]),
    choices: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  })
  .refine((value) => value.kind === "boolean" || (value.choices?.length ?? 0) >= 2, {
    message: "Un réglage à choix doit proposer au moins deux options.",
    path: ["choices"],
  });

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
    return { error: "Vous devez être connecté pour modifier votre collection." };
  }

  return { supabase, userId: user.id };
}

function isContextError(
  context: SupabaseContext | { error: string },
): context is { error: string } {
  return "error" in context;
}

function revalidateCollection(itemId?: string) {
  revalidatePath("/collection");
  if (itemId) revalidatePath(`/collection/${itemId}`);
}

/** Ajoute un jeu BoardGameGeek à la collection (fiche mise en cache). */
export async function addBggGameToCollection(bggId: number): Promise<ActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = z.number().int().positive().safeParse(bggId);
  if (!parsedId.success) {
    return { ok: false, error: "Identifiant de jeu invalide." };
  }

  try {
    const game = await getGameWithCache(parsedId.data);

    const { error } = await context.supabase.from("collection_items").insert({
      user_id: context.userId,
      bgg_id: game.bggId,
    });

    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: "Ce jeu est déjà dans votre collection." };
      }
      if (error.code === "23503") {
        return {
          ok: false,
          error:
            "Le cache des jeux n'est pas accessible (clé SUPABASE_SERVICE_ROLE_KEY manquante).",
        };
      }
      console.error("[MeepleTable] addBggGameToCollection :", error.message);
      return { ok: false, error: "Impossible d'ajouter ce jeu. Réessayez." };
    }

    revalidateCollection();
    return { ok: true };
  } catch (error) {
    if (error instanceof BggError) {
      return { ok: false, error: error.message };
    }
    console.error("[MeepleTable] addBggGameToCollection :", error);
    return { ok: false, error: "Impossible de récupérer la fiche du jeu." };
  }
}

/** Ajoute un jeu saisi à la main (mode dégradé sans BGG). */
export async function addManualGame(input: {
  name: string;
  imageUrl?: string;
  duration?: "fast" | "mid" | "big";
  notes?: string;
}): Promise<ActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsed = manualGameSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Les informations du jeu sont invalides.",
    };
  }

  const { error } = await context.supabase.from("collection_items").insert({
    user_id: context.userId,
    custom_name: parsed.data.name,
    custom_image_url: parsed.data.imageUrl ? parsed.data.imageUrl : null,
    duration: parsed.data.duration ?? null,
    notes: parsed.data.notes ? parsed.data.notes : null,
  });

  if (error) {
    console.error("[MeepleTable] addManualGame :", error.message);
    return { ok: false, error: "Impossible d'ajouter ce jeu. Réessayez." };
  }

  revalidateCollection();
  return { ok: true };
}

/** Met à jour la durée et/ou les notes d'une fiche. */
export async function updateCollectionItem(
  itemId: string,
  patch: { duration?: "fast" | "mid" | "big" | null; notes?: string | null },
): Promise<ActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = z.string().uuid().safeParse(itemId);
  const parsedPatch = itemPatchSchema.safeParse(patch);

  if (!parsedId.success || !parsedPatch.success) {
    return { ok: false, error: "Les modifications sont invalides." };
  }

  const update: TablesUpdate<"collection_items"> = {};
  if ("duration" in parsedPatch.data) update.duration = parsedPatch.data.duration ?? null;
  if ("notes" in parsedPatch.data) update.notes = parsedPatch.data.notes || null;

  if (Object.keys(update).length === 0) return { ok: true };

  const { error } = await context.supabase
    .from("collection_items")
    .update(update)
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] updateCollectionItem :", error.message);
    return { ok: false, error: "Impossible d'enregistrer les modifications." };
  }

  revalidateCollection(parsedId.data);
  return { ok: true };
}

/** Supprime une fiche de la collection. */
export async function deleteCollectionItem(itemId: string): Promise<ActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = z.string().uuid().safeParse(itemId);
  if (!parsedId.success) return { ok: false, error: "Fiche introuvable." };

  const { error } = await context.supabase
    .from("collection_items")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    console.error("[MeepleTable] deleteCollectionItem :", error.message);
    return { ok: false, error: "Impossible de supprimer cette fiche." };
  }

  revalidateCollection();
  return { ok: true };
}

/** Ajoute un réglage optionnel à une fiche. */
export async function addGameOption(
  itemId: string,
  input: { label: string; kind: "boolean" | "choice"; choices?: string[] },
): Promise<ActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedId = z.string().uuid().safeParse(itemId);
  const parsed = optionSchema.safeParse(input);

  if (!parsedId.success || !parsed.success) {
    return {
      ok: false,
      error: parsed.success
        ? "Fiche introuvable."
        : (parsed.error.issues[0]?.message ?? "Réglage invalide."),
    };
  }

  const choices =
    parsed.data.kind === "choice" ? Array.from(new Set(parsed.data.choices ?? [])) : null;

  const { data: last } = await context.supabase
    .from("game_options")
    .select("position")
    .eq("collection_item_id", parsedId.data)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await context.supabase.from("game_options").insert({
    collection_item_id: parsedId.data,
    label: parsed.data.label,
    kind: parsed.data.kind,
    choices,
    position: (last?.position ?? -1) + 1,
  });

  if (error) {
    console.error("[MeepleTable] addGameOption :", error.message);
    return { ok: false, error: "Impossible d'ajouter ce réglage." };
  }

  revalidateCollection(parsedId.data);
  return { ok: true };
}

/** Supprime un réglage optionnel. */
export async function deleteGameOption(
  optionId: string,
  itemId: string,
): Promise<ActionResult> {
  const context = await getContext();
  if (isContextError(context)) return { ok: false, error: context.error };

  const parsedOption = z.string().uuid().safeParse(optionId);
  const parsedItem = z.string().uuid().safeParse(itemId);

  if (!parsedOption.success || !parsedItem.success) {
    return { ok: false, error: "Réglage introuvable." };
  }

  const { error } = await context.supabase
    .from("game_options")
    .delete()
    .eq("id", parsedOption.data);

  if (error) {
    console.error("[MeepleTable] deleteGameOption :", error.message);
    return { ok: false, error: "Impossible de supprimer ce réglage." };
  }

  revalidateCollection(parsedItem.data);
  return { ok: true };
}
