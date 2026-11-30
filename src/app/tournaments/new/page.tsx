import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewTournamentForm } from "@/app/tournaments/new/new-tournament-form";
import { PaperCard } from "@/components/design/paper-card";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Nouveau tournoi",
  description: "Créez un tournoi et invitez vos joueurs en quelques secondes.",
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
        Les tournois
      </Link>

      <header className="mt-6">
        <p className="label-mono text-brass-light/80">Nouvelle compétition</p>
        <h1 className="font-display text-paper mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
          Ouvrir un tournoi
        </h1>
        <p className="text-paper/65 mt-3 max-w-lg text-sm leading-relaxed">
          Un nom, un nombre de parties, des joueurs : le carnet est prêt. Vous pourrez
          lancer les matchs un par un, à votre rythme.
        </p>
      </header>

      <PaperCard tilt="left" paperclip className="mt-8 px-5 py-7 sm:px-8 sm:py-9">
        <NewTournamentForm ownerName={profile?.displayName ?? "Moi"} />
      </PaperCard>
    </div>
  );
}
