import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

/**
 * Retour du lien magique / OAuth : échange le code contre une session,
 * puis redirige vers la page demandée.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));

  // Google et Supabase peuvent nous renvoyer une erreur explicite plutôt qu'un
  // code (fournisseur mal configuré, consentement refusé, lien expiré). Sans ce
  // traitement, tous ces cas retombaient sur « lien-invalide », qui est
  // trompeur et masque la vraie cause.
  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (providerError) {
    console.error("[MeepleTable] Retour d'authentification en erreur :", providerError);
    const detail = encodeURIComponent(providerError.slice(0, 200));
    return NextResponse.redirect(`${origin}/login?erreur=google&detail=${detail}`);
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?erreur=configuration`);
  }

  let failure: string | null = null;
  let reason = "lien-invalide";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[MeepleTable] exchangeCodeForSession :", error.message);
    failure = error.message;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[MeepleTable] verifyOtp :", error.message);
    failure = error.message;
  } else {
    // Ni code, ni token : c'est la signature d'une URL de retour absente de la
    // liste blanche Supabase, qui nous renvoie ici les mains vides.
    failure = "aucun code d'authentification reçu (URL de retour non autorisée ?)";
    reason = "retour-incomplet";
    console.error("[MeepleTable] Callback sans code ni token_hash.");
  }

  const detail = encodeURIComponent((failure ?? "erreur inconnue").slice(0, 200));
  return NextResponse.redirect(`${origin}/login?erreur=${reason}&detail=${detail}`);
}
