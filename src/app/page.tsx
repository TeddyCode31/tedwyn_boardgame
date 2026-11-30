import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BarChart3, Dices, Library, TrendingUp, Trophy } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";
import { PoweredByBgg } from "@/components/design/powered-by-bgg";
import { AddToCollectionButton } from "@/components/trends/add-to-collection-button";
import { getCurrentProfile } from "@/lib/supabase/server";
import { listTournaments } from "@/lib/tournaments/queries";
import { listAppTrends, listBggHot } from "@/lib/trends/queries";

const modules = [
  {
    number: "01",
    icon: Library,
    title: "La collection",
    text: "Ajoutez vos jeux en un clic, complétez-les avec BoardGameGeek ou à la main, rangez-les par durée et notez leurs réglages.",
    href: "/collection",
    cta: "Voir ma collection",
  },
  {
    number: "02",
    icon: Dices,
    title: "Les tournois",
    text: "Deux à huit joueurs, un nombre de parties, et c'est parti. Tirage au sort du jeu et des réglages, vainqueur en un clic.",
    href: "/tournaments",
    cta: "Lancer un tournoi",
  },
  {
    number: "03",
    icon: BarChart3,
    title: "Les statistiques",
    text: "Victoires, séries en cours, jeux préférés : chaque tournoi raconte son histoire, match après match.",
    href: "/tournaments",
    cta: "Explorer les stats",
  },
] as const;

export default async function HomePage() {
  const profile = await getCurrentProfile();
  const [appTrends, bggHot, tournaments] = await Promise.all([
    listAppTrends(6),
    listBggHot(6),
    profile ? listTournaments() : Promise.resolve([]),
  ]);

  const authenticated = profile !== null;
  const activeTournament =
    tournaments.find((tournament) => tournament.status === "active") ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      {/* Héros */}
      <section className="grid items-center gap-10 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="space-y-7">
          <p className="label-mono text-brass-light/80">Le carnet de parties</p>
          <h1 className="font-display text-paper max-w-xl text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Vos jeux, vos tournois,
            <span className="text-brass-light block">vos histoires de table.</span>
          </h1>
          <p className="text-paper/75 max-w-lg text-lg leading-relaxed">
            MeepleTable rassemble votre collection, organise vos tournois entre amis et
            garde la trace de chaque victoire — comme un carnet de fiches bristol posé sur
            le feutre.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={authenticated ? "/collection" : "/login"}
              className="btn-brass-solid"
            >
              {authenticated ? "Reprendre mon carnet" : "Ouvrir mon carnet"}
              <ArrowRight className="size-3.5" />
            </Link>
            <Link href={authenticated ? "/tournaments" : "/about"} className="btn-brass">
              {authenticated ? "Voir mes tournois" : "À propos"}
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:justify-self-end">
          <div
            aria-hidden="true"
            className="border-paper-border/40 bg-paper-shade/20 absolute inset-x-6 top-6 h-full rotate-[3deg] rounded-[3px] border"
          />
          <PaperCard tilt="right" paperclip className="px-7 pt-10 pb-7">
            <p className="label-mono text-brass-dark">Fiche de match · n° 12</p>
            <h2 className="font-display text-ink mt-3 text-2xl leading-tight font-semibold">
              Harmonies
            </h2>
            <p className="text-ink-soft mt-1 text-sm">Plateau Terre · 3 joueurs</p>

            <div className="bg-ink/15 my-5 h-px w-full" />

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink flex items-center gap-2 text-sm">
                  <span className="bg-player-1 size-2.5 rounded-full" />
                  Tedwyn
                </span>
                <span className="text-ink-soft font-mono text-xs">2 victoires</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink flex items-center gap-2 text-sm">
                  <span className="bg-player-2 size-2.5 rounded-full" />
                  Emmalyn
                </span>
                <span className="text-player-2-ink font-mono text-xs font-bold">
                  3 victoires
                </span>
              </div>
            </div>

            <div className="border-ink/20 mt-6 flex items-center justify-between border-t border-dashed pt-4">
              <span className="label-mono text-ink-faint text-[0.6rem]">
                Partie du 14/03/2026
              </span>
              <span className="label-mono bg-brass text-ink rounded-full px-2.5 py-1 text-[0.55rem]">
                Vainqueur
              </span>
            </div>
          </PaperCard>
        </div>
      </section>

      {/* Accès rapide au tournoi actif */}
      {activeTournament ? (
        <section aria-labelledby="tournoi-actif" className="pb-16">
          <PaperCard className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brass/15 text-brass-dark">
                <Trophy className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="label-mono text-[0.55rem] text-ink-faint">
                  Reprendre la partie
                </p>
                <h2
                  id="tournoi-actif"
                  className="mt-1 font-display text-lg font-semibold text-ink"
                >
                  {activeTournament.name}
                </h2>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {activeTournament.playedCount} / {activeTournament.targetGames}{" "}
                  parties
                  {activeTournament.leaderNames.length > 0
                    ? ` · en tête : ${activeTournament.leaderNames.join(", ")}`
                    : ""}
                </p>
              </div>
            </div>
            <Link
              href={`/tournaments/${activeTournament.id}`}
              className="btn-brass shrink-0 gap-2"
            >
              Continuer
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </PaperCard>
        </section>
      ) : null}

      {/* Modules */}
      <section aria-labelledby="modules-titre" className="pb-20">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="label-mono text-brass-light/70">Trois gestes</p>
            <h2
              id="modules-titre"
              className="font-display text-paper mt-2 text-2xl font-semibold sm:text-3xl"
            >
              Tout votre carnet, sans effort
            </h2>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module) => (
            <PaperCard
              key={module.number}
              tilt={module.number === "02" ? "left" : "none"}
              className="flex h-full flex-col px-6 pt-8 pb-6"
            >
              <div className="flex items-start justify-between">
                <module.icon className="text-brass-dark size-6" aria-hidden="true" />
                <span className="label-mono text-ink-faint text-[0.6rem]">
                  {module.number}
                </span>
              </div>
              <h3 className="font-display text-ink mt-5 text-xl font-semibold">
                {module.title}
              </h3>
              <p className="text-ink-soft mt-2 flex-1 text-sm leading-relaxed">
                {module.text}
              </p>
              <Link
                href={module.href}
                className="label-mono text-brass-dark hover:text-ink focus-visible:outline-brass-dark mt-6 inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {module.cta}
                <ArrowRight className="size-3" />
              </Link>
            </PaperCard>
          ))}
        </div>
      </section>

      {/* Tendances */}
      <section aria-labelledby="tendances-titre" className="pb-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-mono text-brass-light/70">Tendances</p>
            <h2
              id="tendances-titre"
              className="font-display text-paper mt-2 text-2xl font-semibold sm:text-3xl"
            >
              Les jeux qui font la table
            </h2>
          </div>
          <Link
            href={authenticated ? "/collection" : "/login"}
            className="label-mono text-brass-light/80 hover:text-brass-light inline-flex items-center gap-2 transition-colors"
          >
            Ma collection
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <PaperCard className="flex flex-col px-6 pt-8 pb-7">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-ink flex items-center gap-2 text-lg font-semibold">
                <TrendingUp className="text-brass-dark size-4" aria-hidden="true" />
                Dans l&apos;app
              </h3>
              <span className="label-mono text-ink-faint text-[0.6rem]">
                30 derniers jours
              </span>
            </div>
            <p className="text-ink-soft mt-3 text-sm leading-relaxed">
              Le classement anonyme des jeux les plus joués et les plus collectionnés par
              la communauté MeepleTable.
            </p>

            {appTrends.length > 0 ? (
              <ol className="mt-5 flex-1 space-y-2">
                {appTrends.map((trend, index) => (
                  <li
                    key={trend.bggId}
                    className="border-ink/10 bg-paper-shade/50 flex items-center gap-3 rounded-sm border px-3 py-2"
                  >
                    <span className="label-mono text-brass-dark w-5 shrink-0 text-center text-[0.6rem]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {trend.imageUrl ? (
                      <Image
                        src={trend.imageUrl}
                        alt=""
                        width={36}
                        height={36}
                        className="size-9 shrink-0 rounded-[2px] object-cover"
                      />
                    ) : (
                      <span className="bg-paper grid size-9 shrink-0 place-items-center rounded-[2px]">
                        <Library className="text-ink/30 size-4" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-ink truncate text-sm font-semibold">
                        {trend.name}
                      </p>
                      <p className="label-mono text-ink-faint mt-0.5 text-[0.5rem]">
                        {trend.matchesCount} match{trend.matchesCount > 1 ? "s" : ""} ·{" "}
                        {trend.collectorsCount} collection
                        {trend.collectorsCount > 1 ? "s" : ""}
                      </p>
                    </div>
                    <AddToCollectionButton
                      bggId={trend.bggId}
                      gameName={trend.name}
                      authenticated={authenticated}
                      compact
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="border-ink/15 text-ink-faint mt-5 flex-1 rounded-sm border border-dashed px-4 py-8 text-center text-sm">
                Pas encore assez de parties pour un classement. Ajoutez des jeux et lancez
                un tournoi : les tendances se rempliront d&apos;elles-mêmes.
              </p>
            )}
          </PaperCard>

          <PaperCard tilt="left" className="flex flex-col px-6 pt-8 pb-7">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-ink flex items-center gap-2 text-lg font-semibold">
                <Trophy className="text-brass-dark size-4" aria-hidden="true" />
                Le radar BoardGameGeek
              </h3>
              <span className="label-mono text-ink-faint text-[0.6rem]">
                Mis à jour toutes les heures
              </span>
            </div>
            <p className="text-ink-soft mt-3 flex-1 text-sm leading-relaxed">
              Les jeux du moment selon BoardGameGeek, prêts à rejoindre votre collection.
            </p>

            {bggHot.status === "ok" && bggHot.items.length > 0 ? (
              <ol className="mt-5 space-y-2">
                {bggHot.items.map((item) => (
                  <li
                    key={item.bggId}
                    className="border-ink/10 bg-paper-shade/50 flex items-center gap-3 rounded-sm border px-3 py-2"
                  >
                    <span className="label-mono text-brass-dark w-5 shrink-0 text-center text-[0.6rem]">
                      {item.rank}
                    </span>
                    {item.thumbnailUrl ? (
                      <Image
                        src={item.thumbnailUrl}
                        alt=""
                        width={36}
                        height={36}
                        className="size-9 shrink-0 rounded-[2px] object-cover"
                      />
                    ) : (
                      <span className="bg-paper grid size-9 shrink-0 place-items-center rounded-[2px]">
                        <Library className="text-ink/30 size-4" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-ink truncate text-sm font-semibold">
                        {item.name}
                      </p>
                      <p className="label-mono text-ink-faint mt-0.5 text-[0.5rem]">
                        {item.year ?? "Année inconnue"}
                      </p>
                    </div>
                    <AddToCollectionButton
                      bggId={item.bggId}
                      gameName={item.name}
                      authenticated={authenticated}
                      compact
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="border-ink/15 text-ink-faint mt-5 rounded-sm border border-dashed px-4 py-8 text-center text-sm">
                {bggHot.status === "not_configured"
                  ? "Le radar s'activera dès que le token BoardGameGeek sera validé. En attendant, ajoutez vos jeux à la main."
                  : bggHot.status === "error"
                    ? bggHot.message
                    : "Aucun jeu tendance pour le moment."}
              </p>
            )}

            <PoweredByBgg className="mt-6" />
          </PaperCard>
        </div>
      </section>
    </div>
  );
}
