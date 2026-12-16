import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL."),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(20, "NEXT_PUBLIC_SUPABASE_ANON_KEY is empty or invalid."),
});

export type SupabasePublicConfig = z.infer<typeof publicEnvSchema>;

/**
 * Public Supabase configuration.
 * Returns `null` while the app is not connected to Supabase yet, so the site
 * stays viewable in degraded mode.
 */
export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
  });

  if (!parsed.success) {
    console.error(
      "[MeepleTable] Invalid Supabase configuration:",
      parsed.error.issues.map((issue) => issue.message).join(" "),
    );
    return null;
  }

  return parsed.data;
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}

/** Service role key — server only. */
export function getServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key && key.length > 0 ? key : null;
}

/** BoardGameGeek token — server only. */
export function getBggToken(): string | null {
  const token = process.env.BGG_API_TOKEN;
  return token && token.trim().length > 0 ? token.trim() : null;
}

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}
