import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getServiceRoleKey, getSupabasePublicConfig } from "@/lib/env";

/**
 * Service role client: bypasses RLS.
 * Server only (BoardGameGeek cache, aggregates). Never expose it to the browser.
 */
export function createAdminClient() {
  const config = getSupabasePublicConfig();
  const serviceRoleKey = getServiceRoleKey();

  if (!config || !serviceRoleKey) return null;

  return createSupabaseClient<Database>(config.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
