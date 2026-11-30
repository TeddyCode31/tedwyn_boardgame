import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";
import { PoweredByBgg } from "@/components/design/powered-by-bgg";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "MeepleTable : la collection, les tournois et les statistiques de vos parties de jeux de société. Crédits et conditions d'utilisation.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
      <p className="label-mono text-brass-light/80">À propos</p>
      <h1 className="font-display text-paper mt-3 text-4xl leading-tight font-semibold sm:text-5xl">
        Un carnet de parties,
        <span className="text-brass-light block">posé sur le feutre.</span>
      </h1>

      <div className="mt-10 grid gap-6">
        <PaperCard tilt="left" className="px-6 py-8 sm:px-9 sm:py-10">
          <div className="text-ink-soft space-y-4 text-[1.02rem] leading-relaxed">
            <p>
              <strong className="text-ink font-semibold">MeepleTable</strong> réunit en un
              seul endroit la collection de jeux de société d&apos;un foyer, les tournois
              organisés entre proches et les statistiques de chaque partie. Les joueurs
              n&apos;ont pas besoin de compte : seuls les noms comptent.
            </p>
            <p>
              L&apos;application est pensée pour être utilisée à table, sur un téléphone,
              d&apos;une seule main : ajouter un jeu, tirer un jeu au sort, désigner le
              vainqueur d&apos;un clic, puis laisser le carnet tenir les comptes.
            </p>
            <p>
              Les fiches de jeux sont enrichies grâce à la base de données de
              BoardGameGeek. Les données sont affichées telles quelles, sans modification.
            </p>
          </div>
        </PaperCard>

        <div className="grid gap-6 sm:grid-cols-2">
          <PaperCard className="flex flex-col px-6 py-7">
            <h2 className="font-display text-ink text-lg font-semibold">
              Source des données
            </h2>
            <p className="text-ink-soft mt-2 flex-1 text-sm leading-relaxed">
              Les informations de jeux (noms, images, notes, durées) proviennent de
              BoardGameGeek, utilisées sans modification pour un usage non commercial.
            </p>
            <PoweredByBgg className="mt-5" />
          </PaperCard>

          <PaperCard className="flex flex-col px-6 py-7">
            <h2 className="font-display text-ink text-lg font-semibold">Contact</h2>
            <p className="text-ink-soft mt-2 flex-1 text-sm leading-relaxed">
              Une question, une suggestion ou un souci avec votre carnet ? Écrivez-nous,
              nous lisons tout.
            </p>
            <a
              href={`mailto:${SITE.contactEmail}`}
              className="label-mono text-brass-dark hover:text-ink focus-visible:outline-brass-dark mt-5 inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Mail className="size-3.5" aria-hidden="true" />
              {SITE.contactEmail}
            </a>
          </PaperCard>
        </div>

        <div className="border-felt-line/70 bg-felt-raised/40 rounded-sm border px-6 py-5">
          <p className="text-paper/70 text-sm leading-relaxed">
            MeepleTable est un projet privé, à{" "}
            <strong className="text-paper">usage non commercial</strong>. Il n&apos;est ni
            affilié ni sponsorisé par BoardGameGeek.
          </p>
        </div>
      </div>

      <p className="mt-10">
        <Link
          href="/"
          className="label-mono text-brass-light/80 hover:text-brass-light focus-visible:outline-brass-light transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          ← Retour à l&apos;accueil
        </Link>
      </p>
    </div>
  );
}
