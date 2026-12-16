import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";
import { PoweredByBgg } from "@/components/design/powered-by-bgg";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "MeepleTable: your board game collection, tournaments and match statistics. Credits and terms of use.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
      <p className="label-mono text-brass-light/80">About</p>
      <h1 className="font-display text-paper mt-3 text-4xl leading-tight font-semibold sm:text-5xl">
        A game night log,
        <span className="text-brass-light block">laid out on the felt.</span>
      </h1>

      <div className="mt-10 grid gap-6">
        <PaperCard tilt="left" className="px-6 py-8 sm:px-9 sm:py-10">
          <div className="text-ink-soft space-y-4 text-[1.02rem] leading-relaxed">
            <p>
              <strong className="text-ink font-semibold">MeepleTable</strong> brings
              together your household&apos;s board game collection, tournaments between
              friends and the statistics of every match. Players do not need an account:
              only names matter.
            </p>
            <p>
              The app is designed to be used at the table, on a phone, with one hand: add
              a game, draw one at random, pick the winner in one click, then let the
              notebook keep score.
            </p>
            <p>
              Game sheets are enriched with data from BoardGameGeek. Data is displayed
              as-is, without modification.
            </p>
          </div>
        </PaperCard>

        <div className="grid gap-6 sm:grid-cols-2">
          <PaperCard className="flex flex-col px-6 py-7">
            <h2 className="font-display text-ink text-lg font-semibold">Data source</h2>
            <p className="text-ink-soft mt-2 flex-1 text-sm leading-relaxed">
              Game information (names, images, ratings, playing times) comes from
              BoardGameGeek, used without modification for non-commercial purposes.
            </p>
            <PoweredByBgg className="mt-5" />
          </PaperCard>

          <PaperCard className="flex flex-col px-6 py-7">
            <h2 className="font-display text-ink text-lg font-semibold">Contact</h2>
            <p className="text-ink-soft mt-2 flex-1 text-sm leading-relaxed">
              A question, a suggestion or a problem with your notebook? Write to us, we
              read everything.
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
            MeepleTable is a private project for{" "}
            <strong className="text-paper">non-commercial use</strong>. It is not
            affiliated with or sponsored by BoardGameGeek.
          </p>
        </div>
      </div>

      <p className="mt-10">
        <Link
          href="/"
          className="label-mono text-brass-light/80 hover:text-brass-light focus-visible:outline-brass-light transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          ← Back to home
        </Link>
      </p>
    </div>
  );
}
