import { NextResponse } from "next/server";
import { bggClient } from "@/lib/bgg";
import { bggErrorResponse, bggNotConfiguredResponse } from "@/lib/bgg/http";

export const dynamic = "force-dynamic";

/**
 * Proxy serveur de la liste « hot » BoardGameGeek.
 * Le fetch Next met la réponse en cache une heure.
 */
export async function GET() {
  if (!bggClient.isConfigured()) {
    return bggNotConfiguredResponse();
  }

  try {
    const items = await bggClient.getHot(24);
    return NextResponse.json({ items });
  } catch (error) {
    return bggErrorResponse(error);
  }
}
