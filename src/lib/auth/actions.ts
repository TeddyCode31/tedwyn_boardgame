"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSiteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AuthActionResult = {
  status: "sent" | "error";
  message: string;
};

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("This email address is not valid.");

function safeNextPath(value: string | undefined | null): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

/**
 * Origin used to build the authentication callback URL.
 *
 * This origin must be listed in Supabase → Authentication → URL Configuration
 * → Redirect URLs, otherwise Supabase ignores `redirectTo` and sends the user
 * to the default Site URL without an exchange code: sign-in fails silently.
 *
 * In production we therefore prefer `NEXT_PUBLIC_SITE_URL`, a stable origin
 * that can be declared once and for all. Relying on the `x-forwarded-host`
 * header produced a different origin for every Vercel preview deployment,
 * which by construction can never be on the allow-list.
 */
async function getOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (process.env.NODE_ENV === "production" && configured) {
    return configured.replace(/\/+$/, "");
  }

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (!host) return getSiteUrl().replace(/\/+$/, "");
  const proto =
    headerStore.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Sends a magic sign-in link by email.
 */
export async function requestMagicLink(
  email: string,
  next?: string,
): Promise<AuthActionResult> {
  const parsed = emailSchema.safeParse(email);

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Invalid email address.",
    };
  }

  const supabase = await createClient();

  if (!supabase) {
    return {
      status: "error",
      message:
        "Sign-in is not configured yet: set the Supabase environment variables in .env.local.",
    };
  }

  const origin = await getOrigin();
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`;

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: redirectTo,
      shouldCreateUser: true,
    },
  });

  if (error) {
    console.error("[MeepleTable] signInWithOtp:", error.message);

    if (error.status === 429) {
      return {
        status: "error",
        message: "Too many requests in a short time. Try again in a few minutes.",
      };
    }

    return {
      status: "error",
      message: "Could not send the sign-in link. Try again in a moment.",
    };
  }

  return {
    status: "sent",
    message: `A sign-in link has just been sent to ${parsed.data}. Remember to check your spam folder.`,
  };
}

/**
 * Sign in with Google OAuth (when the provider is enabled in Supabase).
 */
export async function signInWithGoogle(next?: string) {
  const supabase = await createClient();

  if (!supabase) {
    redirect("/login?error=configuration");
  }

  const origin = await getOrigin();
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  if (error || !data.url) {
    // The detail is passed back to the login screen: without it, a disabled
    // Google provider and an unauthorised redirect URL produce exactly the
    // same generic message, and diagnosis is impossible without server logs.
    console.error(
      "[MeepleTable] signInWithOAuth:",
      error?.message,
      "| redirectTo =",
      redirectTo,
    );

    const detail = error?.message ?? "no authorisation URL returned";
    redirect(`/login?error=google&detail=${encodeURIComponent(detail.slice(0, 200))}`);
  }

  redirect(data.url);
}

/** Form variant of Google sign-in. */
export async function signInWithGoogleAction(formData: FormData) {
  const next = formData.get("next");
  await signInWithGoogle(typeof next === "string" ? next : undefined);
}

/**
 * Sign out.
 */
export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}
