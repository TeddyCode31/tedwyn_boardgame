export type AuthErrorSlug =
  "invalid-link" | "google" | "incomplete-callback" | "configuration";

/**
 * Supabase error codes that mean the sign-in link itself can no longer be
 * used (expired, already consumed, or the PKCE verifier is gone). They must
 * show the "request a new link" message, not the Google/OAuth failure one.
 */
const LINK_ERROR_CODES = new Set([
  "otp_expired",
  "flow_state_expired",
  "flow_state_not_found",
  "bad_code_verifier",
]);

/**
 * Maps the error parameters Supabase appends to a failed auth redirect
 * (`?error=...&error_code=...&error_description=...`) to a login-screen slug.
 */
export function authErrorSlugFromSupabase(
  error: string | null | undefined,
  errorCode: string | null | undefined,
): AuthErrorSlug {
  if (errorCode && LINK_ERROR_CODES.has(errorCode)) return "invalid-link";
  if (error === "otp_expired") return "invalid-link";
  return "google";
}
