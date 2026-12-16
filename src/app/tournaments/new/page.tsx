import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewTournamentForm } from "@/app/tournaments/new/new-tournament-form";
import { PaperCard } from "@/components/design/paper-card";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "New tournament",
  description: "Create a tournament and invite your players in seconds.",
};

export default async function NewTournamentPage() {
  const profile = await getCurrentProfile();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Link
        href="/tournaments"
        className="label-mono text-brass-light/80 hover:text-brass-light focus-visible:outline-brass-light inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Tournaments
      </Link>

      <header className="mt-6">
        <p className="label-mono text-brass-light/80">New competition</p>
        <h1 className="font-display text-paper mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
          Open a tournament
        </h1>
        <p className="text-paper/65 mt-3 max-w-lg text-sm leading-relaxed">
          A name, a number of matches, some players: the notebook is ready. You can start
          the matches one by one, at your own pace.
        </p>
      </header>

      <PaperCard tilt="left" paperclip className="mt-8 px-5 py-7 sm:px-8 sm:py-9">
        <NewTournamentForm ownerName={profile?.displayName ?? "Me"} />
      </PaperCard>
    </div>
  );
}
