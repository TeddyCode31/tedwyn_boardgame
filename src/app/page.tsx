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
    title: "The collection",
    text: "Add your games in one click, enrich them with BoardGameGeek or by hand, filter them by playing time and record their settings.",
    href: "/collection",
    cta: "View my collection",
  },
  {
    number: "02",
    icon: Dices,
    title: "Tournaments",
    text: "Two to eight players, a number of matches, and off you go. Random draw of the game and its settings, winner in one click.",
    href: "/tournaments",
    cta: "Start a tournament",
  },
  {
    number: "03",
    icon: BarChart3,
    title: "Statistics",
    text: "Wins, current streaks, favourite games: every tournament tells its story, match after match.",
    href: "/tournaments",
    cta: "Explore stats",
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
      {/* Hero */}
      <section className="grid items-center gap-10 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="space-y-7">
          <p className="label-mono text-brass-light/80">The game night log</p>
          <h1 className="font-display text-paper max-w-xl text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Your games, your tournaments,
            <span className="text-brass-light block">your table stories.</span>
          </h1>
          <p className="text-paper/75 max-w-lg text-lg leading-relaxed">
            MeepleTable gathers your collection, runs tournaments with friends and keeps
            track of every win — like a notebook of index cards resting on the felt.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={authenticated ? "/collection" : "/login"}
              className="btn-brass-solid"
            >
              {authenticated ? "Resume my notebook" : "Open my notebook"}
              <ArrowRight className="size-3.5" />
            </Link>
            <Link href={authenticated ? "/tournaments" : "/about"} className="btn-brass">
              {authenticated ? "View my tournaments" : "About"}
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:justify-self-end">
          <div
            aria-hidden="true"
            className="border-paper-border/40 bg-paper-shade/20 absolute inset-x-6 top-6 h-full rotate-[3deg] rounded-[3px] border"
          />
          <PaperCard tilt="right" paperclip className="px-7 pt-10 pb-7">
            <p className="label-mono text-brass-dark">Match card · no. 12</p>
            <h2 className="font-display text-ink mt-3 text-2xl leading-tight font-semibold">
              Harmonies
            </h2>
            <p className="text-ink-soft mt-1 text-sm">Land board · 3 players</p>

            <div className="bg-ink/15 my-5 h-px w-full" />

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink flex items-center gap-2 text-sm">
                  <span className="bg-player-1 size-2.5 rounded-full" />
                  Tedwyn
                </span>
                <span className="text-ink-soft font-mono text-xs">2 wins</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink flex items-center gap-2 text-sm">
                  <span className="bg-player-2 size-2.5 rounded-full" />
                  Emmalyn
                </span>
                <span className="text-player-2-ink font-mono text-xs font-bold">
                  3 wins
                </span>
              </div>
            </div>

            <div className="border-ink/20 mt-6 flex items-center justify-between border-t border-dashed pt-4">
              <span className="label-mono text-ink-faint text-[0.6rem]">
                Match of 14/03/2026
              </span>
              <span className="label-mono bg-brass text-ink rounded-full px-2.5 py-1 text-[0.55rem]">
                Winner
              </span>
            </div>
          </PaperCard>
        </div>
      </section>

      {/* Quick access to the active tournament */}
      {activeTournament ? (
        <section aria-labelledby="active-tournament" className="pb-16">
          <PaperCard className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="bg-brass/15 text-brass-dark grid size-10 shrink-0 place-items-center rounded-full">
                <Trophy className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="label-mono text-ink-faint text-[0.55rem]">
                  Resume the game
                </p>
                <h2
                  id="active-tournament"
                  className="font-display text-ink mt-1 text-lg font-semibold"
                >
                  {activeTournament.name}
                </h2>
                <p className="text-ink-soft mt-0.5 text-sm">
                  {activeTournament.playedCount} / {activeTournament.targetGames} matches
                  {activeTournament.leaderNames.length > 0
                    ? ` · leading: ${activeTournament.leaderNames.join(", ")}`
                    : ""}
                </p>
              </div>
            </div>
            <Link
              href={`/tournaments/${activeTournament.id}`}
              className="btn-brass shrink-0 gap-2"
            >
              Continue
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </PaperCard>
        </section>
      ) : null}

      {/* Modules */}
      <section aria-labelledby="modules-title" className="pb-20">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="label-mono text-brass-light/70">Three steps</p>
            <h2
              id="modules-title"
              className="font-display text-paper mt-2 text-2xl font-semibold sm:text-3xl"
            >
              Your whole notebook, effortlessly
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

      {/* Trends */}
      <section aria-labelledby="trends-title" className="pb-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-mono text-brass-light/70">Trends</p>
            <h2
              id="trends-title"
              className="font-display text-paper mt-2 text-2xl font-semibold sm:text-3xl"
            >
              Games making the table
            </h2>
          </div>
          <Link
            href={authenticated ? "/collection" : "/login"}
            className="label-mono text-brass-light/80 hover:text-brass-light inline-flex items-center gap-2 transition-colors"
          >
            My collection
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <PaperCard className="flex flex-col px-6 pt-8 pb-7">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-ink flex items-center gap-2 text-lg font-semibold">
                <TrendingUp className="text-brass-dark size-4" aria-hidden="true" />
                In the app
              </h3>
              <span className="label-mono text-ink-faint text-[0.6rem]">
                Last 30 days
              </span>
            </div>
            <p className="text-ink-soft mt-3 text-sm leading-relaxed">
              The anonymous ranking of the most played and most collected games across the
              MeepleTable community.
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
                        {trend.matchesCount} match{trend.matchesCount > 1 ? "es" : ""} ·{" "}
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
                Not enough matches for a ranking yet. Add games and start a tournament:
                trends will fill up on their own.
              </p>
            )}
          </PaperCard>

          <PaperCard tilt="left" className="flex flex-col px-6 pt-8 pb-7">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-ink flex items-center gap-2 text-lg font-semibold">
                <Trophy className="text-brass-dark size-4" aria-hidden="true" />
                The BoardGameGeek radar
              </h3>
              <span className="label-mono text-ink-faint text-[0.6rem]">
                Updated hourly
              </span>
            </div>
            <p className="text-ink-soft mt-3 flex-1 text-sm leading-relaxed">
              The games of the moment according to BoardGameGeek, ready to join your
              collection.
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
                        {item.year ?? "Unknown year"}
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
                  ? "The radar will light up as soon as the BoardGameGeek token is approved. In the meantime, add your games by hand."
                  : bggHot.status === "error"
                    ? bggHot.message
                    : "No trending games right now."}
              </p>
            )}

            <PoweredByBgg className="mt-6" />
          </PaperCard>
        </div>
      </section>
    </div>
  );
}
