import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PaperCard } from "@/components/design/paper-card";
import { LoginForm } from "@/app/login/login-form";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre carnet MeepleTable par lien magique.",
};

const errorMessages: Record<string, string> = {
  "lien-invalide":
    "Ce lien de connexion n'est plus valide. Demandez-en un nouveau ci-dessous.",
  google: "La connexion Google n'a pas abouti. Vous pouvez essayer par e-mail.",
  "retour-incomplet":
    "L'authentification s'est terminée sans jeton de connexion. L'URL de retour n'est probablement pas autorisée dans la configuration Supabase.",
  configuration:
    "La connexion n'est pas encore configurée sur cette installation (variables Supabase manquantes).",
};

function safeNextPath(value: string | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erreur?: string; detail?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const configured = isSupabaseConfigured();

  if (configured) {
    const user = await getCurrentUser();
    if (user) redirect(next);
  }

  const errorMessage = params.erreur ? errorMessages[params.erreur] : undefined;

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-14 pb-20 sm:px-6 sm:pt-20">
      <p className="label-mono text-brass-light/80">Connexion</p>
      <h1 className="font-display text-paper mt-3 text-3xl leading-tight font-semibold sm:text-4xl">
        Retrouver mon carnet
      </h1>
      <p className="text-paper/65 mt-3 text-sm leading-relaxed">
        Entrez votre adresse e-mail : nous vous envoyons un lien pour vous connecter, sans
        mot de passe.
      </p>

      <PaperCard tilt="right" paperclip className="mt-8 px-6 py-8 sm:px-8">
        {configured ? (
          <>
            {errorMessage ? (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/5 text-destructive mb-5 rounded-sm border px-3 py-2 text-sm"
              >
                <p>{errorMessage}</p>
                {/* Détail technique renvoyé par Supabase ou Google. Volontairement
                    visible : c'est ce qui distingue un fournisseur désactivé
                    d'une URL de retour non autorisée. */}
                {params.detail ? (
                  <p className="mt-1.5 font-mono text-[0.7rem] leading-snug break-words opacity-80">
                    {params.detail.slice(0, 200)}
                  </p>
                ) : null}
              </div>
            ) : null}
            <LoginForm next={next === "/" ? undefined : next} />
          </>
        ) : (
          <div className="space-y-4">
            <h2 className="font-display text-ink text-xl font-semibold">
              Configuration requise
            </h2>
            <p className="text-ink-soft text-sm leading-relaxed">
              Cette installation n&apos;est pas encore reliée à Supabase. Renseignez{" "}
              <code className="bg-ink/8 rounded px-1 py-0.5 font-mono text-[0.8em]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              et{" "}
              <code className="bg-ink/8 rounded px-1 py-0.5 font-mono text-[0.8em]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              dans <code className="font-mono text-[0.8em]">.env.local</code>, puis
              redémarrez le serveur.
            </p>
            <p className="text-ink-soft text-sm">
              Le guide complet se trouve dans le{" "}
              <Link href="/about" className="underline underline-offset-4">
                README
              </Link>
              .
            </p>
          </div>
        )}
      </PaperCard>

      <p className="text-paper/50 mt-6 text-center text-xs">
        <Link href="/" className="underline-offset-4 hover:underline">
          ← Retour à l&apos;accueil
        </Link>
      </p>
    </div>
  );
}
