import { NextResponse } from "next/server";
import { BggError, BggNotConfiguredError } from "@/lib/bgg/client";
import { getCurrentUser } from "@/lib/supabase/server";

/**
 * Garde d'authentification des proxys BoardGameGeek.
 *
 * Le token BGG est une ressource partagée et limitée en débit (usage non
 * commercial). Ces routes ne doivent donc jamais servir d'API publique : sans
 * cette vérification, n'importe qui pouvait consommer le quota du token.
 *
 * Renvoie une réponse 401 à retourner telle quelle, ou `null` si l'utilisateur
 * est bien connecté.
 */
export async function requireUser(): Promise<NextResponse | null> {
  const user = await getCurrentUser();
  if (user) return null;

  return NextResponse.json(
    { error: "Vous devez être connecté.", code: "unauthorized" },
    { status: 401 },
  );
}

const NOT_CONFIGURED_MESSAGE =
  "La recherche BoardGameGeek n'est pas encore activée (token manquant). Vous pouvez ajouter le jeu à la main.";

export function bggNotConfiguredResponse() {
  return NextResponse.json(
    { error: NOT_CONFIGURED_MESSAGE, code: "not_configured" },
    { status: 503 },
  );
}

export function bggErrorResponse(error: unknown) {
  if (error instanceof BggNotConfiguredError) {
    return bggNotConfiguredResponse();
  }

  if (error instanceof BggError) {
    return NextResponse.json(
      { error: error.message, code: "bgg_error" },
      { status: error.status && error.status >= 400 ? error.status : 502 },
    );
  }

  console.error("[MeepleTable] Erreur BGG inattendue :", error);
  return NextResponse.json(
    {
      error: "Une erreur inattendue est survenue. Réessayez dans un instant.",
      code: "unknown",
    },
    { status: 500 },
  );
}
