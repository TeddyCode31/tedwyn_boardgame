import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authErrorSlugFromSupabase } from "@/lib/auth/errors";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicConfig } from "@/lib/env";

/** Pages accessible without signing in. */
const PUBLIC_ROUTES = new Set(["/", "/login", "/about"]);

/** Prefixes accessible without signing in (auth callbacks). */
const PUBLIC_PREFIXES = ["/auth"];

function isPublicPath(pathname: string) {
  if (PUBLIC_ROUTES.has(pathname)) return true;
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Supabase redirects failed email-link verifications to the callback URL, or
  // to the Site URL when Supabase rejected the callback URL. An expired or
  // already-used magic link therefore lands on `/` with `?error_code=otp_expired`
  // and the home page would silently ignore it. Forward those errors to the
  // login screen with a readable message.
  const incoming = request.nextUrl;
  const supabaseError = incoming.searchParams.get("error");
  const supabaseErrorCode = incoming.searchParams.get("error_code");
  const supabaseErrorDescription = incoming.searchParams.get("error_description");

  if (
    incoming.pathname !== "/auth/callback" &&
    (supabaseErrorCode || (supabaseError && supabaseErrorDescription))
  ) {
    const redirectUrl = incoming.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.search = "";
    redirectUrl.hash = "";
    redirectUrl.searchParams.set(
      "error",
      authErrorSlugFromSupabase(supabaseError, supabaseErrorCode),
    );
    const detail = supabaseErrorDescription ?? supabaseError;
    if (detail) redirectUrl.searchParams.set("detail", detail.slice(0, 200));
    return NextResponse.redirect(redirectUrl);
  }

  const config = getSupabasePublicConfig();

  // Degraded mode: without Supabase the app stays viewable, but private pages
  // redirect to the login screen.
  if (!config) {
    if (!isPublicPath(request.nextUrl.pathname)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.search = "";
      redirectUrl.searchParams.set("error", "configuration");
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  const supabase = createServerClient<Database>(
    config.NEXT_PUBLIC_SUPABASE_URL,
    config.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (!user && !isPublicPath(pathname)) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.search = "";
    redirectUrl.searchParams.set("next", `${pathname}${search}`);

    const redirect = NextResponse.redirect(redirectUrl);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  if (user && pathname === "/login") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/";
    redirectUrl.search = "";

    const redirect = NextResponse.redirect(redirectUrl);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}
