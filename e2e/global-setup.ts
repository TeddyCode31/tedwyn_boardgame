import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const TEST_EMAIL = process.env.E2E_EMAIL ?? "e2e@meepletable.test";

/** Charge .env.local (et .env) sans dépendance supplémentaire. */
function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      const content = readFileSync(file, "utf8");
      for (const line of content.split(/\r?\n/)) {
        const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (!match) continue;
        const [, key, rawValue] = match;
        if (process.env[key] !== undefined) continue;
        process.env[key] = rawValue.replace(/^["']|["']$/g, "");
      }
    } catch {
      // Fichier absent : on garde les variables déjà présentes.
    }
  }
}

/**
 * Prépare un utilisateur de test et une collection minimale,
 * puis enregistre une session Playwright valide.
 */
export default async function globalSetup() {
  loadEnv();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRole) {
    throw new Error(
      "E2E : renseignez NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local.",
    );
  }

  const admin = createClient(url, serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userList, error: listError } = await admin.auth.admin.listUsers();
  if (listError) throw listError;

  let user = userList.users.find((candidate) => candidate.email === TEST_EMAIL);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: TEST_EMAIL,
      email_confirm: true,
      user_metadata: { display_name: "Tedwyn" },
    });
    if (error || !data.user) {
      throw error ?? new Error("E2E : impossible de créer l'utilisateur de test.");
    }
    user = data.user;
  }

  const { data: existingItems } = await admin
    .from("collection_items")
    .select("id")
    .eq("user_id", user.id)
    .eq("custom_name", "Harmonies")
    .limit(1);

  if (!existingItems || existingItems.length === 0) {
    const { data: item, error: itemError } = await admin
      .from("collection_items")
      .insert({
        user_id: user.id,
        custom_name: "Harmonies",
        duration: "mid",
      })
      .select("id")
      .single();

    if (itemError) throw itemError;

    await admin.from("game_options").insert([
      {
        collection_item_id: item.id,
        label: "Plateau",
        kind: "choice",
        choices: ["Eau", "Terre"],
        position: 0,
      },
      {
        collection_item_id: item.id,
        label: "Extension",
        kind: "boolean",
        choices: null,
        position: 1,
      },
    ]);
  }

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: TEST_EMAIL,
  });

  if (linkError || !link.properties.hashed_token) {
    throw linkError ?? new Error("E2E : impossible de générer le lien magique.");
  }

  const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(
    `${baseURL}/auth/callback?token_hash=${encodeURIComponent(link.properties.hashed_token)}&type=magiclink&next=/tournaments`,
  );
  await page.waitForURL(/\/tournaments$/, { timeout: 30_000 });

  await context.storageState({ path: "e2e/.auth/state.json" });
  await browser.close();
}
