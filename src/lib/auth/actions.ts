"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSiteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AuthActionResult = {
  status: "sent" | "error";
  message: string;
};

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Cette adresse e-mail n'est pas valide.");

function safeNextPath(value: string | undefined | null): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

async function getOrigin(): Promise<string> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (!host) return getSiteUrl();
  const proto =
    headerStore.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Envoie un lien de connexion magique par e-mail.
 */
export async function requestMagicLink(
  email: string,
  next?: string,
): Promise<AuthActionResult> {
  const parsed = emailSchema.safeParse(email);

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Adresse e-mail invalide.",
    };
  }

  const supabase = await createClient();

  if (!supabase) {
    return {
      status: "error",
      message:
        "La connexion n'est pas encore configurée : renseignez les variables Supabase dans .env.local.",
    };
  }

  const origin = await getOrigin();
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`;

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: redirectTo,
      shouldCreateUser: true,
    },
  });

  if (error) {
    console.error("[MeepleTable] signInWithOtp :", error.message);

    if (error.status === 429) {
      return {
        status: "error",
        message: "Trop de demandes en peu de temps. Réessayez dans quelques minutes.",
      };
    }

    return {
      status: "error",
      message: "Impossible d'envoyer le lien de connexion. Réessayez dans un instant.",
    };
  }

  return {
    status: "sent",
    message: `Un lien de connexion vient d'être envoyé à ${parsed.data}. Pensez à vérifier les indésirables.`,
  };
}

/**
 * Connexion via Google OAuth (si le fournisseur est activé dans Supabase).
 */
export async function signInWithGoogle(next?: string) {
  const supabase = await createClient();

  if (!supabase) {
    redirect("/login?erreur=configuration");
  }

  const origin = await getOrigin();
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  if (error || !data.url) {
    console.error("[MeepleTable] signInWithOAuth :", error?.message);
    redirect("/login?erreur=google");
  }

  redirect(data.url);
}

/** Variante « formulaire » de la connexion Google. */
export async function signInWithGoogleAction(formData: FormData) {
  const next = formData.get("next");
  await signInWithGoogle(typeof next === "string" ? next : undefined);
}

/**
 * Déconnexion.
 */
export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}
