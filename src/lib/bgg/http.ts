import { NextResponse } from "next/server";
import { BggError, BggNotConfiguredError } from "@/lib/bgg/client";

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
