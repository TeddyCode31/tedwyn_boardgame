import { NextResponse, type NextRequest } from "next/server";
import { bggClient } from "@/lib/bgg";
import { bggErrorResponse, bggNotConfiguredResponse, requireUser } from "@/lib/bgg/http";

export const dynamic = "force-dynamic";

/**
 * Server proxy for BoardGameGeek search.
 * The token stays server-side.
 */
export async function GET(request: NextRequest) {
  const denied = await requireUser();
  if (denied) return denied;

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  if (!bggClient.isConfigured()) {
    return bggNotConfiguredResponse();
  }

  try {
    const results = await bggClient.searchGames(query);
    return NextResponse.json({ results });
  } catch (error) {
    return bggErrorResponse(error);
  }
}
