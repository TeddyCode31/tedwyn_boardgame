import { describe, expect, it } from "vitest";
import { authErrorSlugFromSupabase } from "@/lib/auth/errors";

describe("authErrorSlugFromSupabase", () => {
  it("maps an expired magic link to invalid-link", () => {
    expect(authErrorSlugFromSupabase("access_denied", "otp_expired")).toBe(
      "invalid-link",
    );
  });

  it("maps missing PKCE verifier / flow errors to invalid-link", () => {
    expect(authErrorSlugFromSupabase(null, "flow_state_not_found")).toBe("invalid-link");
    expect(authErrorSlugFromSupabase(null, "bad_code_verifier")).toBe("invalid-link");
  });

  it("keeps other provider failures on the google slug", () => {
    expect(authErrorSlugFromSupabase("access_denied", "access_denied")).toBe("google");
    expect(authErrorSlugFromSupabase("server_error", null)).toBe("google");
  });
});
