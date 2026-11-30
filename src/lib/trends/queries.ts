import "server-only";

import { bggClient, BggError } from "@/lib/bgg";
import { createClient } from "@/lib/supabase/server";

export type AppTrend = {
  bggId: number;
  name: string;
  imageUrl: string | null;
  matchesCount: number;
  collectorsCount: number;
};

export type HotTrend = {
  bggId: number;
  rank: number;
  name: string;
  year: number | null;
  thumbnailUrl: string | null;
};

export type TrendsResult<T> =
  | { status: "ok"; items: T[] }
  | { status: "not_configured" }
  | { status: "error"; message: string };

export async function listAppTrends(limit = 8): Promise<AppTrend[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("trending_app_games", {
    days: 30,
    lim: limit,
  });

  if (error) {
    console.error("[MeepleTable] trending_app_games :", error.message);
    return [];
  }

  return (data ?? []).map((row) => ({
    bggId: row.bgg_id,
    name: row.name,
    imageUrl: row.image_url,
    matchesCount: Number(row.matches_count),
    collectorsCount: Number(row.collectors_count),
  }));
}

/** Tendances BGG, mises en cache une heure côté fetch Next. */
export async function listBggHot(limit = 8): Promise<TrendsResult<HotTrend>> {
  if (!bggClient.isConfigured()) {
    return { status: "not_configured" };
  }

  try {
    const items = await bggClient.getHot(limit);
    return {
      status: "ok",
      items: items.map((item) => ({
        bggId: item.bggId,
        rank: item.rank,
        name: item.name,
        year: item.year,
        thumbnailUrl: item.thumbnailUrl,
      })),
    };
  } catch (error) {
    console.error("[MeepleTable] listBggHot :", error);
    return {
      status: "error",
      message:
        error instanceof BggError
          ? error.message
          : "Les tendances BoardGameGeek sont indisponibles pour le moment.",
    };
  }
}
