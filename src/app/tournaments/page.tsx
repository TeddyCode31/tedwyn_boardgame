import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Plus, Trophy } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";
import { formatDateFR } from "@/lib/format";
import { listTournaments } from "@/lib/tournaments/queries";

export const metadata: Metadata = {
  title: "Mes tournois",
  description: "Tous vos tournois, leur progression et leur classement.",
};

export default async function TournamentsPage() {
  const tournaments = await listTournaments();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono text-brass-light/80">Les tournois</p>
          <h1 className="font-display text-paper mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
            Le carnet de compétition
          </h1>
          <p className="text-paper/65 mt-3 max-w-xl text-sm leading-relaxed">
            {tournaments.length === 0
              ? "Aucun tournoi pour l'instant. Ouvrez le premier et choisissez vos parties."
              : `${tournaments.length} tournoi${tournaments.length > 1 ? "s" : ""} — ${tournaments.filter((t) => t.status === "active").length} en cours.`}
          </p>
        </div>

        <Link href="/tournaments/new" className="btn-brass-solid gap-2">
          <Plus className="size-4" aria-hidden="true" />
          Nouveau tournoi
        </Link>
      </header>

      {tournaments.length > 0 ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {tournaments.map((tournament, index) => {
            const finished = tournament.status === "finished";
            const progress = Math.min(
              100,
              Math.round((tournament.playedCount / tournament.targetGames) * 100),
            );

            return (
              <li key={tournament.id}>
                <Link
                  href={`/tournaments/${tournament.id}`}
                  className="group focus-visible:outline-brass-light block h-full rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  <PaperCard
                    tilt={index % 2 === 0 ? "left" : "right"}
                    paperclip={index % 3 === 0}
                    className="flex h-full flex-col px-5 py-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="label-mono text-ink-faint text-[0.55rem]">
                          {finished ? "Clôturé" : "En cours"} ·{" "}
                          {formatDateFR(tournament.createdAt)}
                        </p>
                        <h2 className="font-display text-ink mt-2 truncate text-xl font-semibold">
                          {tournament.name}
                        </h2>
                      </div>
                      <span
                        className={
                          finished
                            ? "label-mono border-ink/15 bg-paper-shade text-ink-soft shrink-0 rounded-full border px-2.5 py-1 text-[0.5rem]"
                            : "label-mono border-brass-dark/30 bg-brass/15 text-brass-dark shrink-0 rounded-full border px-2.5 py-1 text-[0.5rem]"
                        }
                      >
                        {finished ? "Terminé" : "Actif"}
                      </span>
                    </div>

                    <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                      <div className="border-ink/10 bg-paper-shade/60 rounded-sm border px-2 py-2">
                        <dt className="label-mono text-ink-faint text-[0.5rem]">
                          Joueurs
                        </dt>
                        <dd className="text-ink mt-1 font-mono text-lg font-bold">
                          {tournament.playerCount}
                        </dd>
                      </div>
                      <div className="border-ink/10 bg-paper-shade/60 rounded-sm border px-2 py-2">
                        <dt className="label-mono text-ink-faint text-[0.5rem]">
                          Parties
                        </dt>
                        <dd className="text-ink mt-1 font-mono text-lg font-bold">
                          {tournament.playedCount}
                          <span className="text-ink-faint text-sm font-normal">
                            /{tournament.targetGames}
                          </span>
                        </dd>
                      </div>
                      <div className="border-ink/10 bg-paper-shade/60 rounded-sm border px-2 py-2">
                        <dt className="label-mono text-ink-faint text-[0.5rem]">
                          En tête
                        </dt>
                        <dd className="font-display text-ink mt-1 truncate text-sm font-semibold">
                          {tournament.leaderNames.length > 0
                            ? tournament.leaderNames.join(", ")
                            : "—"}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4">
                      <div
                        className="bg-ink/10 h-1.5 overflow-hidden rounded-full"
                        role="progressbar"
                        aria-valuenow={progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Progression du tournoi"
                      >
                        <div
                          className="bg-brass h-full rounded-full"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="border-ink/15 mt-4 flex items-center justify-between border-t border-dashed pt-3">
                      <span className="label-mono text-ink-faint text-[0.55rem]">
                        {finished ? "Voir le palmarès" : "Reprendre la partie"}
                      </span>
                      <ArrowUpRight
                        className="text-brass-dark size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </PaperCard>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="border-felt-line mt-10 rounded-sm border border-dashed px-6 py-16 text-center">
          <Trophy className="text-brass-light/60 mx-auto size-9" aria-hidden="true" />
          <p className="font-display text-paper mt-4 text-xl">Aucun tournoi encore</p>
          <p className="text-paper/60 mx-auto mt-2 max-w-sm text-sm leading-relaxed">
            Choisissez un nombre de parties, ajoutez vos joueurs, puis lancez les matchs.
            Le classement se tient tout seul.
          </p>
          <Link href="/tournaments/new" className="btn-brass mt-6 gap-2">
            <Plus className="size-4" aria-hidden="true" />
            Créer un tournoi
          </Link>
        </div>
      )}
    </div>
  );
}
