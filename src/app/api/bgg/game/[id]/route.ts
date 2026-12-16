import { NextResponse, type NextRequest } from "next/server";
import { BggNotConfiguredError, bggClient } from "@/lib/bgg";
import { getGameWithCache } from "@/lib/bgg/cache";
import { bggErrorResponse, bggNotConfiguredResponse, requireUser } from "@/lib/bgg/http";

export const dynamic = "force-dynamic";

/**
 * Proxy serveur d'une fiche BoardGameGeek, avec cache partagé (30 jours).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireUser();
  if (denied) return denied;

  const { id } = await params;
  const bggId = Number(id);

  if (!Number.isInteger(bggId) || bggId <= 0) {
    return NextResponse.json(
      { error: "Identifiant de jeu invalide.", code: "bad_request" },
      { status: 400 },
    );
  }

  try {
    const game = await getGameWithCache(bggId);
    return NextResponse.json({ game });
  } catch (error) {
    // Sans token, une fiche déjà en cache reste servie par getGameWithCache.
    if (error instanceof BggNotConfiguredError && !bggClient.isConfigured()) {
      return bggNotConfiguredResponse();
    }
    return bggErrorResponse(error);
  }
}
