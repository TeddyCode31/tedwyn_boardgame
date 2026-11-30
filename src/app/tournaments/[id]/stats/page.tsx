import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  ArrowLeft,
  BarChart3,
  Crown,
  Flame,
  Handshake,
  Layers,
  Star,
  Swords,
} from "lucide-react";
import { MatchCard } from "@/components/tournaments/match-card";
import { GameFilter, WinsByGameChart } from "@/components/tournaments/stats-charts";
import { PaperCard } from "@/components/design/paper-card";
import { formatDateFR } from "@/lib/format";
import { getTournament } from "@/lib/tournaments/queries";
import {
  computeGameBreakdown,
  computeStandings,
  favouriteGamesByPlayer,
  mostPlayedGame,
} from "@/lib/tournaments/stats";
import { playerBgClass, playerColorVar } from "@/lib/tournaments/player-colors";
import { cn } from "@/lib/utils";

const getTournamentCached = cache(getTournament);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const tournament = await getTournamentCached(id);

  return {
    title: tournament ? `Statistiques — ${tournament.name}` : "Statistiques",
    description: "Victoires, séries et jeux favoris du tournoi.",
  };
}

export default async function TournamentStatsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tournament = await getTournamentCached(id);

  if (!tournament) notFound();

  const standings = computeStandings(tournament.players, tournament.matches);
  const breakdown = computeGameBreakdown(tournament.players, tournament.matches);
  const mostPlayed = mostPlayedGame(breakdown);
  const favourites = favouriteGamesByPlayer(tournament.players, tournament.matches);
  const finished = tournament.matches.filter((match) => match.isFinished);
  const draws = standings[0]?.draws ?? 0;

  const bestStreak =
    [...standings].sort((a, b) => b.bestStreak - a.bestStreak)[0] ?? null;
  const hottest =
    [...standings].sort((a, b) => b.currentStreak - a.currentStreak)[0] ?? null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Link
        href={`/tournaments/${tournament.id}`}
        className="label-mono text-brass-light/80 hover:text-brass-light focus-visible:outline-brass-light inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Le tournoi
      </Link>

      <header className="mt-6">
        <p className="label-mono text-brass-light/80">Tableau de bord</p>
        <h1 className="font-display text-paper mt-2 text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          {tournament.name}
        </h1>
        <p className="text-paper/65 mt-3 max-w-xl text-sm leading-relaxed">
          {finished.length} partie{finished.length > 1 ? "s" : ""} terminée
          {finished.length > 1 ? "s" : ""} sur {tournament.targetGames} — {draws} égalité
          {draws > 1 ? "s" : ""}. Démarré le {formatDateFR(tournament.createdAt)}.
        </p>
      </header>

      <section className="mt-8" aria-labelledby="scores">
        <h2 id="scores" className="sr-only">
          Score par joueur
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {standings.map((standing, index) => {
            const playerIndex = tournament.players.findIndex(
              (player) => player.id === standing.playerId,
            );

            return (
              <div
                key={standing.playerId}
                className={cn(
                  "border-ink/10 bg-paper relative overflow-hidden rounded-sm border px-3.5 py-3.5",
                  index === 0 && standing.wins > 0 && "border-brass-dark/40",
                )}
              >
                <span
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: playerColorVar(playerIndex) }}
                  aria-hidden="true"
                />
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-paper grid size-6 shrink-0 place-items-center rounded-full font-mono text-[0.6rem] font-bold",
                      playerBgClass(playerIndex),
                    )}
                    aria-hidden="true"
                  >
                    {standing.position}
                  </span>
                  <p className="font-display text-ink truncate text-sm font-semibold">
                    {standing.displayName}
                  </p>
                </div>
                <p className="text-ink mt-3 font-mono text-3xl leading-none font-bold">
                  {standing.wins}
                  <span className="text-ink-faint ml-1 text-xs font-normal">
                    victoire{standing.wins > 1 ? "s" : ""}
                  </span>
                </p>
                <p className="label-mono text-ink-faint mt-2 text-[0.55rem]">
                  {standing.winRate.toFixed(1)}% de réussite
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <PaperCard className="px-5 py-6 sm:px-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="text-brass-dark size-5" aria-hidden="true" />
            <h2 className="font-display text-ink text-xl font-semibold">
              Victoires par jeu
            </h2>
          </div>
          <p className="text-ink-soft mt-1 mb-4 text-sm">
            Chaque barre empile les victoires des joueurs sur un même jeu.
          </p>
          <WinsByGameChart players={tournament.players} rows={breakdown} />
        </PaperCard>

        <PaperCard className="px-5 py-6 sm:px-6">
          <div className="flex items-center gap-2">
            <Layers className="text-brass-dark size-5" aria-hidden="true" />
            <h2 className="font-display text-ink text-xl font-semibold">
              Détail par jeu
            </h2>
          </div>
          <p className="text-ink-soft mt-1 mb-4 text-sm">
            Choisissez un jeu pour voir qui le domine.
          </p>
          <GameFilter players={tournament.players} rows={breakdown} />
        </PaperCard>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <RecordCard
          icon={<Star className="size-4" aria-hidden="true" />}
          label="Jeu le plus joué"
          value={mostPlayed ? mostPlayed.gameName : "—"}
          detail={
            mostPlayed
              ? `${mostPlayed.total} partie${mostPlayed.total > 1 ? "s" : ""}`
              : "Aucune partie"
          }
        />
        <RecordCard
          icon={<Flame className="size-4" aria-hidden="true" />}
          label="Meilleure série"
          value={
            bestStreak && bestStreak.bestStreak > 0
              ? `${bestStreak.bestStreak} d'affilée`
              : "—"
          }
          detail={
            bestStreak && bestStreak.bestStreak > 0
              ? bestStreak.displayName
              : "Pas encore"
          }
        />
        <RecordCard
          icon={<Swords className="size-4" aria-hidden="true" />}
          label="Série en cours"
          value={
            hottest && hottest.currentStreak > 0
              ? `${hottest.currentStreak} victoire${hottest.currentStreak > 1 ? "s" : ""}`
              : "—"
          }
          detail={
            hottest && hottest.currentStreak > 0
              ? hottest.displayName
              : "Personne sur une série"
          }
        />
        <RecordCard
          icon={<Handshake className="size-4" aria-hidden="true" />}
          label="Égalités"
          value={String(draws)}
          detail={draws > 1 ? "parties sans vainqueur" : "partie sans vainqueur"}
        />
      </div>

      <PaperCard className="mt-6 px-5 py-6 sm:px-6">
        <div className="flex items-center gap-2">
          <Crown className="text-brass-dark size-5" aria-hidden="true" />
          <h2 className="font-display text-ink text-xl font-semibold">
            Le jeu de chacun
          </h2>
        </div>
        <p className="text-ink-soft mt-1 mb-4 text-sm">
          Le jeu où chaque joueur a remporté le plus de victoires.
        </p>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tournament.players.map((player, index) => {
            const favourite = favourites.get(player.id) ?? null;

            return (
              <li
                key={player.id}
                className="border-ink/10 bg-paper-shade/50 rounded-sm border px-3 py-3"
              >
                <p className="text-ink flex items-center gap-2 text-sm font-semibold">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: playerColorVar(index) }}
                    aria-hidden="true"
                  />
                  {player.displayName}
                </p>
                <p className="font-display text-ink-soft mt-1.5 text-base font-semibold">
                  {favourite ? favourite.gameName : "—"}
                </p>
                <p className="label-mono text-ink-faint mt-1 text-[0.55rem]">
                  {favourite
                    ? `${favourite.wins} victoire${favourite.wins > 1 ? "s" : ""}`
                    : "Aucune victoire"}
                </p>
              </li>
            );
          })}
        </ul>
      </PaperCard>

      <PaperCard className="mt-6 px-5 py-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-ink text-xl font-semibold">
            Journal des matchs
          </h2>
          <span className="label-mono text-ink-faint text-[0.55rem]">
            {tournament.matches.length} entrée{tournament.matches.length > 1 ? "s" : ""}
          </span>
        </div>

        {tournament.matches.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {tournament.matches.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                players={tournament.players}
                readOnly
              />
            ))}
          </ul>
        ) : (
          <p className="border-ink/20 text-ink-soft mt-4 rounded-sm border border-dashed px-4 py-8 text-center text-sm">
            Aucun match encore. Le journal se remplira au fil des parties.
          </p>
        )}
      </PaperCard>
    </div>
  );
}

function RecordCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="border-ink/10 bg-paper rounded-sm border px-4 py-4">
      <p className="label-mono text-ink-faint flex items-center gap-1.5 text-[0.55rem]">
        <span className="text-brass-dark">{icon}</span>
        {label}
      </p>
      <p className="font-display text-ink mt-2 truncate text-lg font-semibold">{value}</p>
      <p className="text-ink-faint mt-0.5 truncate text-xs">{detail}</p>
    </div>
  );
}
