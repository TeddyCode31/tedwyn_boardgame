import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PaperCard } from "@/components/design/paper-card";
import { LoginForm } from "@/app/login/login-form";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your MeepleTable notebook with a magic link.",
};

const errorMessages: Record<string, string> = {
  "invalid-link":
    "This sign-in link has expired or has already been used. Request a new one below and open the most recent email — each new link cancels the previous one.",
  google: "Google sign-in did not complete. You can try with email instead.",
  "incomplete-callback":
    "Authentication finished without a session token. The redirect URL is probably not allowed in the Supabase configuration.",
  configuration:
    "Sign-in is not configured on this installation yet (missing Supabase variables).",
};

function safeNextPath(value: string | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; detail?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const configured = isSupabaseConfigured();

  if (configured) {
    const user = await getCurrentUser();
    if (user) redirect(next);
  }

  const errorMessage = params.error ? errorMessages[params.error] : undefined;

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-14 pb-20 sm:px-6 sm:pt-20">
      <p className="label-mono text-brass-light/80">Sign in</p>
      <h1 className="font-display text-paper mt-3 text-3xl leading-tight font-semibold sm:text-4xl">
        Find my notebook
      </h1>
      <p className="text-paper/65 mt-3 text-sm leading-relaxed">
        Enter your email address: we will send you a link to sign in, with no password.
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
                {/* Technical detail returned by Supabase or Google. Deliberately
                    visible: it distinguishes a disabled provider from an
                    unauthorised redirect URL. */}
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
              Configuration required
            </h2>
            <p className="text-ink-soft text-sm leading-relaxed">
              This installation is not connected to Supabase yet. Set{" "}
              <code className="bg-ink/8 rounded px-1 py-0.5 font-mono text-[0.8em]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="bg-ink/8 rounded px-1 py-0.5 font-mono text-[0.8em]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              in <code className="font-mono text-[0.8em]">.env.local</code>, then
              restart the server.
            </p>
            <p className="text-ink-soft text-sm">
              The full guide is in the{" "}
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
          ← Back to home
        </Link>
      </p>
    </div>
  );
}
