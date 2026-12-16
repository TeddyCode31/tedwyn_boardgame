import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, BarChart3, Clock, Dices, Swords, Trophy, Users } from "lucide-react";
import { MatchCard } from "@/components/tournaments/match-card";
import { MatchLauncher } from "@/components/tournaments/match-launcher";
import { TournamentLifecycle } from "@/components/tournaments/tournament-lifecycle";
import { PaperCard } from "@/components/design/paper-card";
import { formatDate } from "@/lib/format";
import { getTournament, listCollectionGamesForMatch } from "@/lib/tournaments/queries";
import { computeStandings, tournamentWinners } from "@/lib/tournaments/stats";
import { playerBgClass } from "@/lib/tournaments/player-colors";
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
    title: tournament?.name ?? "Tournament",
    description: tournament
      ? `Tournament ${tournament.name}: standings, matches and statistics.`
      : "MeepleTable tournament.",
  };
}

export default async function TournamentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tournament = await getTournamentCached(id);

  if (!tournament) notFound();

  const standings = computeStandings(tournament.players, tournament.matches);
  const winners = tournamentWinners(standings);
  const finished = tournament.matches.filter((match) => match.isFinished);
  const ongoing = tournament.matches.filter((match) => !match.isFinished);
  const progress = Math.min(
    100,
    Math.round((finished.length / tournament.targetGames) * 100),
  );
  const games = tournament.status === "active" ? await listCollectionGamesForMatch() : [];
  const readOnly = tournament.status === "finished";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Link
        href="/tournaments"
        className="label-mono text-brass-light/80 hover:text-brass-light focus-visible:outline-brass-light inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Tournaments
      </Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="label-mono text-brass-light/80">
              {readOnly ? "Closed tournament" : "Active tournament"} ·{" "}
              {formatDate(tournament.createdAt)}
            </p>
            <h1 className="font-display text-paper mt-2 text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
              {tournament.name}
            </h1>
            <p className="text-paper/65 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" aria-hidden="true" />
                {tournament.players.length} player
                {tournament.players.length > 1 ? "s" : ""}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Swords className="size-4" aria-hidden="true" />
                {finished.length} / {tournament.targetGames} matches
              </span>
              {ongoing.length > 0 ? (
                <span className="text-brass-light inline-flex items-center gap-1.5">
                  <Clock className="size-4" aria-hidden="true" />
                  {ongoing.length} in progress
                </span>
              ) : null}
            </p>
          </div>

          <Link href={`/tournaments/${tournament.id}/stats`} className="btn-brass gap-2">
            <BarChart3 className="size-4" aria-hidden="true" />
            Statistics
          </Link>
        </div>

        <div className="mt-5">
          <div
            className="bg-felt-raised h-2 overflow-hidden rounded-full"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tournament progress"
          >
            <div
              className="bg-brass h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="label-mono text-paper/45 mt-1.5 text-[0.55rem]">
            {progress}% complete
          </p>
        </div>
      </header>

      <div className="mt-8 space-y-6">
        {winners.length > 0 && readOnly ? (
          <PaperCard tilt="left" paperclip className="px-6 py-6">
            <p className="label-mono text-brass-dark flex items-center gap-1.5 text-[0.6rem]">
              <Trophy className="size-4" aria-hidden="true" />
              Honours board
            </p>
            <p className="font-display text-ink mt-2 text-2xl font-semibold">
              {winners.map((winner) => winner.displayName).join(" & ")}
            </p>
            <p className="text-ink-soft mt-1 text-sm">
              {winners.length > 1
                ? `${winners[0].wins} wins each, tied at the top.`
                : `${winners[0].wins} win${winners[0].wins > 1 ? "s" : ""} out of ${finished.length} match${finished.length > 1 ? "es" : ""}.`}
            </p>
          </PaperCard>
        ) : null}

        <PaperCard className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
            <h2 className="font-display text-ink text-xl font-semibold">Standings</h2>
            <span className="label-mono text-ink-faint text-[0.55rem]">
              {finished.length} match{finished.length === 1 ? "" : "es"} counted
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-ink/10 bg-paper-shade/60 border-y">
                  <th className="label-mono text-ink-faint px-3 py-2 text-left text-[0.55rem] font-normal">
                    #
                  </th>
                  <th className="label-mono text-ink-faint px-3 py-2 text-left text-[0.55rem] font-normal">
                    Player
                  </th>
                  <th className="label-mono text-ink-faint px-3 py-2 text-right text-[0.55rem] font-normal">
                    W
                  </th>
                  <th className="label-mono text-ink-faint px-3 py-2 text-right text-[0.55rem] font-normal">
                    %
                  </th>
                  <th className="label-mono text-ink-faint px-3 py-2 text-right text-[0.55rem] font-normal">
                    Streak
                  </th>
                  <th className="label-mono text-ink-faint px-3 py-2 text-right text-[0.55rem] font-normal">
                    Best
                  </th>
                </tr>
              </thead>
              <tbody>
                {standings.map((standing, index) => (
                  <tr
                    key={standing.playerId}
                    className={cn(
                      "border-ink/8 border-b last:border-0",
                      index === 0 && standing.wins > 0 && "bg-brass/10",
                    )}
                  >
                    <td className="text-ink-faint px-3 py-3 font-mono text-xs">
                      {index + 1}
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-paper grid size-6 shrink-0 place-items-center rounded-full font-mono text-[0.6rem] font-bold",
                            playerBgClass(
                              tournament.players.findIndex(
                                (player) => player.id === standing.playerId,
                              ),
                            ),
                          )}
                          aria-hidden="true"
                        >
                          {standing.position}
                        </span>
                        <span className="text-ink font-semibold">
                          {standing.displayName}
                        </span>
                        {standing.position === 1 ? (
                          <span className="label-mono border-ink/15 text-ink-faint rounded-full border px-1.5 py-0.5 text-[0.45rem]">
                            you
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="text-ink px-3 py-3 text-right font-mono font-bold">
                      {standing.wins}
                    </td>
                    <td className="text-ink-soft px-3 py-3 text-right font-mono text-xs">
                      {standing.winRate.toFixed(1)}%
                    </td>
                    <td className="text-ink-soft px-3 py-3 text-right font-mono text-xs">
                      {standing.currentStreak}
                    </td>
                    <td className="text-ink-faint px-3 py-3 text-right font-mono text-xs">
                      {standing.bestStreak}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="border-ink/15 text-ink-faint border-t border-dashed px-5 py-3 text-[0.65rem] sm:px-6">
            W = wins · % = wins over finished matches · Streak = current winning run ·
            Best = best run.
            {finished.length > 0 ? ` Draws: ${standings[0]?.draws ?? 0}.` : ""}
          </p>
        </PaperCard>

        {readOnly ? (
          <TournamentLifecycle
            tournamentId={tournament.id}
            targetGames={tournament.targetGames}
            playedCount={finished.length}
            status={tournament.status}
            winnerNames={winners.map((winner) => winner.displayName)}
          />
        ) : (
          <>
            <PaperCard tilt="right" className="px-5 py-6 sm:px-6">
              <div className="flex items-center gap-2">
                <Dices className="text-brass-dark size-5" aria-hidden="true" />
                <h2 className="font-display text-ink text-xl font-semibold">
                  Start a match
                </h2>
              </div>
              <p className="text-ink-soft mt-1 mb-5 text-sm">
                Pick a game from your collection, or let chance decide. Settings are drawn
                at random and remain editable.
              </p>
              <MatchLauncher
                tournamentId={tournament.id}
                games={games}
                disabled={readOnly}
              />
            </PaperCard>

            <TournamentLifecycle
              tournamentId={tournament.id}
              targetGames={tournament.targetGames}
              playedCount={finished.length}
              status={tournament.status}
              winnerNames={winners.map((winner) => winner.displayName)}
            />
          </>
        )}

        <PaperCard className="px-5 py-6 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-ink text-xl font-semibold">Match log</h2>
            <span className="label-mono text-ink-faint text-[0.55rem]">
              {tournament.matches.length} entr{tournament.matches.length === 1 ? "y" : "ies"}
            </span>
          </div>

          {tournament.matches.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {[...ongoing, ...finished].map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  players={tournament.players}
                  readOnly={readOnly}
                />
              ))}
            </ul>
          ) : (
            <p className="border-ink/20 text-ink-soft mt-4 rounded-sm border border-dashed px-4 py-8 text-center text-sm">
              No match yet. Start the first one with the button above.
            </p>
          )}
        </PaperCard>
      </div>
    </div>
  );
}
