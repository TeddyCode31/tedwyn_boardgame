import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, CalendarDays, Clock, Library, Star, Users } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";
import {
  DeleteItemButton,
  NotesEditor,
} from "@/components/collection/item-controls";
import { OptionsManager } from "@/components/collection/options-manager";
import { getCollectionItem } from "@/lib/collection/queries";
import { formatDate } from "@/lib/format";

const getItem = cache(getCollectionItem);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const item = await getItem(id);

  return {
    title: item?.name ?? "Game sheet",
    description: item
      ? `${item.name} in your MeepleTable collection.`
      : "A game from your collection.",
  };
}

function MetaChip({ icon: Icon, children }: { icon: typeof Users; children: ReactNode }) {
  return (
    <span className="border-ink/15 bg-paper-shade/70 text-ink-soft inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
      <Icon className="text-brass-dark size-3.5" aria-hidden="true" />
      {children}
    </span>
  );
}

export default async function CollectionItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await getItem(id);

  if (!item) notFound();

  const players =
    item.minPlayers && item.maxPlayers
      ? item.minPlayers === item.maxPlayers
        ? `${item.minPlayers} player${item.minPlayers > 1 ? "s" : ""}`
        : `${item.minPlayers}–${item.maxPlayers} players`
      : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Link
        href="/collection"
        className="label-mono text-brass-light/80 hover:text-brass-light focus-visible:outline-brass-light inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        The collection
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-8">
        <div className="space-y-5">
          <PaperCard tilt="left" className="overflow-hidden">
            <div className="bg-paper-shade relative aspect-[4/3]">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={`${item.name} box`}
                  fill
                  // See collection-card.tsx: an image entered by hand can be
                  // on any domain, so it bypasses the Next optimiser.
                  unoptimized={item.isCustom}
                  sizes="(min-width: 1024px) 340px, 92vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="text-ink/25 grid h-full place-items-center">
                  <Library className="size-12" aria-hidden="true" />
                </div>
              )}
            </div>
          </PaperCard>

          <PaperCard className="px-5 py-5">
            <p className="label-mono text-ink-faint text-[0.6rem]">
              BoardGameGeek data
            </p>

            <div className="border-ink/15 mt-5 space-y-2 border-t border-dashed pt-4 text-sm">
              <p className="flex items-center justify-between gap-3">
                <span className="text-ink-faint">Added on</span>
                <span className="text-ink font-mono text-xs">
                  {formatDate(item.createdAt)}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-ink-faint">Complexity</span>
                <span className="text-ink font-mono text-xs">
                  {item.weight !== null ? `${item.weight.toFixed(2)} / 5` : "—"}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-ink-faint">Minimum age</span>
                <span className="text-ink font-mono text-xs">
                  {item.minAge !== null ? `${item.minAge}+` : "—"}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-ink-faint">Playing time</span>
                <span className="text-ink font-mono text-xs">
                  {item.playingTime !== null ? `${item.playingTime} min` : "—"}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-ink-faint">Source</span>
                <span className="text-ink font-mono text-xs">
                  {item.isCustom ? "Manual entry" : `BGG #${item.bggId}`}
                </span>
              </p>
            </div>
          </PaperCard>
        </div>

        <div className="space-y-6">
          <header>
            <p className="label-mono text-brass-light/80">
              {item.isCustom ? "Custom entry" : "BoardGameGeek entry"}
            </p>
            <h1 className="font-display text-paper mt-2 text-3xl leading-tight font-semibold sm:text-4xl">
              {item.name}
            </h1>

            <div className="mt-4 flex flex-wrap gap-2">
              {item.year ? <MetaChip icon={CalendarDays}>{item.year}</MetaChip> : null}
              {players ? <MetaChip icon={Users}>{players}</MetaChip> : null}
              {item.playingTime ? (
                <MetaChip icon={Clock}>{item.playingTime} min</MetaChip>
              ) : null}
              {item.rating ? (
                <MetaChip icon={Star}>
                  <span className="text-ink font-semibold">{item.rating.toFixed(1)}</span>
                  <span className="text-ink-faint">/ 10</span>
                </MetaChip>
              ) : null}
            </div>
          </header>

          {item.description ? (
            <PaperCard className="px-6 py-6">
              <h2 className="font-display text-ink text-lg font-semibold">Description</h2>
              <details className="group mt-3">
                <summary className="label-mono text-brass-dark cursor-pointer list-none underline-offset-4 hover:underline">
                  Read the description
                </summary>
                <p className="text-ink-soft mt-3 text-sm leading-relaxed whitespace-pre-line">
                  {item.description}
                </p>
              </details>
            </PaperCard>
          ) : null}

          <PaperCard className="px-6 py-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-ink text-lg font-semibold">Settings</h2>
              <span className="label-mono text-ink-faint text-[0.55rem]">
                {item.options.length} setting{item.options.length > 1 ? "s" : ""}
              </span>
            </div>
            <p className="text-ink-soft mt-1 mb-4 text-sm">
              Expansions, boards, variants: they will be drawn at random before each
              match.
            </p>
            <OptionsManager itemId={item.id} options={item.options} />
          </PaperCard>

          <PaperCard className="px-6 py-6">
            <h2 className="font-display text-ink text-lg font-semibold">Notes</h2>
            <p className="text-ink-soft mt-1 mb-4 text-sm">
              A memory, a house rule, a tip for the next game.
            </p>
            <NotesEditor itemId={item.id} notes={item.notes} />
          </PaperCard>

          <div className="flex justify-end">
            <DeleteItemButton itemId={item.id} itemName={item.name} />
          </div>
        </div>
      </div>
    </div>
  );
}
