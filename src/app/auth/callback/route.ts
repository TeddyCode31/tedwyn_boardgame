import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { authErrorSlugFromSupabase } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

/**
 * Magic link / OAuth callback: exchanges the code for a session, then
 * redirects to the requested page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));

  // Google and Supabase can return an explicit error instead of a code (provider
  // misconfigured, consent denied, expired link). Without this handling, all
  // those cases fell back to "invalid-link", which was misleading and hid the
  // real cause. Keep the technical detail visible on the login screen.
  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (providerError) {
    console.error("[MeepleTable] Authentication callback error:", providerError);
    const slug = authErrorSlugFromSupabase(
      searchParams.get("error"),
      searchParams.get("error_code"),
    );
    const detail = encodeURIComponent(providerError.slice(0, 200));
    return NextResponse.redirect(`${origin}/login?error=${slug}&detail=${detail}`);
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=configuration`);
  }

  let failure: string | null = null;
  let reason = "invalid-link";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[MeepleTable] exchangeCodeForSession:", error.message);
    failure = error.message;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[MeepleTable] verifyOtp:", error.message);
    failure = error.message;
  } else {
    // Neither code nor token: the signature of a redirect URL missing from the
    // Supabase allow-list, which sends us back here empty-handed.
    failure = "no authentication code received (redirect URL not allowed?)";
    reason = "incomplete-callback";
    console.error("[MeepleTable] Callback with neither code nor token_hash.");
  }

  const detail = encodeURIComponent((failure ?? "unknown error").slice(0, 200));
  return NextResponse.redirect(`${origin}/login?error=${reason}&detail=${detail}`);
}
