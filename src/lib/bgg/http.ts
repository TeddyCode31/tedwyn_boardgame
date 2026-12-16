import { NextResponse } from "next/server";
import { BggError, BggNotConfiguredError } from "@/lib/bgg/client";
import { getCurrentUser } from "@/lib/supabase/server";

/**
 * Authentication guard for the BoardGameGeek proxies.
 *
 * The BGG token is a shared, rate-limited resource (non-commercial use). These
 * routes must therefore never act as a public API: without this check, anyone
 * could consume the token quota.
 *
 * Returns a 401 response to pass through as-is, or `null` when the user is
 * properly signed in.
 */
export async function requireUser(): Promise<NextResponse | null> {
  const user = await getCurrentUser();
  if (user) return null;

  return NextResponse.json(
    { error: "You must be signed in.", code: "unauthorized" },
    { status: 401 },
  );
}

const NOT_CONFIGURED_MESSAGE =
  "BoardGameGeek search is not available yet (missing token). You can add the game manually.";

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

  console.error("[MeepleTable] Unexpected BGG error:", error);
  return NextResponse.json(
    {
      error: "An unexpected error occurred. Try again in a moment.",
      code: "unknown",
    },
    { status: 500 },
  );
}
