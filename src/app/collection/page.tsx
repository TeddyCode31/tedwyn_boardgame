import type { Metadata } from "next";
import { Library, SlidersHorizontal } from "lucide-react";
import { BggSearch } from "@/components/collection/bgg-search";
import { CollectionCard } from "@/components/collection/collection-card";
import { RefreshCollectionButton } from "@/components/collection/refresh-collection-button";
import { PaperCard } from "@/components/design/paper-card";
import { listCollectionItems } from "@/lib/collection/queries";
import {
  FILTER_LABELS,
  hasActiveFilters,
  matchesFilters,
  parseFilters,
  serializeFilters,
  type FilterKey,
  type GameFilters,
} from "@/lib/collection/filters";
import type { CollectionItemSummary } from "@/lib/collection/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My collection",
  description: "Your board game collection, enriched by BoardGameGeek.",
};

type SortKey = "recent" | "name" | "rating";

const SORT_LABELS: Record<SortKey, string> = {
  recent: "Recently added",
  name: "Name (A→Z)",
  rating: "Highest rated",
};

/**
 * Ranges offered for each criterion. Named ranges rather than sliders: we
 * filter at the table, on a phone, with one hand.
 */
const FILTER_STEPS: Record<FilterKey, { label: string; min: number; max: number }[]> = {
  weight: [
    { label: "Light", min: 1, max: 2 },
    { label: "Medium", min: 2, max: 3 },
    { label: "Heavy", min: 3, max: 5 },
  ],
  minAge: [
    { label: "8+", min: 4, max: 8 },
    { label: "10+", min: 9, max: 12 },
    { label: "13+", min: 13, max: 18 },
  ],
  playingTime: [
    { label: "< 30 min", min: 5, max: 30 },
    { label: "30–60 min", min: 31, max: 60 },
    { label: "> 60 min", min: 61, max: 240 },
  ],
};

function parseSort(value: string | undefined): SortKey {
  return value === "name" || value === "rating" ? value : "recent";
}

function buildHref(filters: GameFilters, sort: SortKey): string {
  const params = serializeFilters(filters);
  if (sort !== "recent") params.set("sort", sort);
  const query = params.toString();
  return query ? `/collection?${query}` : "/collection";
}

/** Toggles a range: clicking the active range again clears it. */
function toggleStep(
  filters: GameFilters,
  key: FilterKey,
  step: { min: number; max: number },
): GameFilters {
  const current = filters[key];
  const active = current?.min === step.min && current?.max === step.max;
  return { ...filters, [key]: active ? undefined : { min: step.min, max: step.max } };
}

function sortItems(
  items: CollectionItemSummary[],
  sort: SortKey,
): CollectionItemSummary[] {
  const sorted = [...items];

  if (sort === "name") {
    sorted.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  } else if (sort === "rating") {
    sorted.sort((a, b) => {
      if (a.rating === null && b.rating === null)
        return a.name.localeCompare(b.name, "en");
      if (a.rating === null) return 1;
      if (b.rating === null) return -1;
      return b.rating - a.rating;
    });
  }

  return sorted;
}

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const sort = parseSort(typeof params.sort === "string" ? params.sort : undefined);

  const items = await listCollectionItems();

  // Expansions stay in the collection (we know we own them) but are not
  // standalone games: they are left out of the main grid and grouped
  // separately, then offered as options when launching a match.
  const baseGames = items.filter((item) => !item.isExpansion);
  const expansions = items.filter((item) => item.isExpansion);

  const filtered = baseGames.filter((item) => matchesFilters(item, filters));
  const visible = sortItems(filtered, sort);
  const visibleExpansions = sortItems(expansions, sort);

  // One target per distinct BoardGameGeek id: the shared sheet may back both a
  // base game and an expansion in the same collection.
  const refreshTargets = Array.from(
    new Map(
      items
        .filter(
          (item): item is CollectionItemSummary & { bggId: number } =>
            item.bggId !== null,
        )
        .map((item) => [item.bggId, { bggId: item.bggId, name: item.name }]),
    ).values(),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono text-brass-light/80">My collection</p>
          <h1 className="font-display text-paper mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
            The collection
          </h1>
          <p className="text-paper/65 mt-3 max-w-xl text-sm leading-relaxed">
            {items.length === 0
              ? "Your shelf is still empty. Search for a game to get started."
              : `${items.length} game${items.length > 1 ? "s" : ""} on the shelf — ${visible.length} shown.`}
          </p>
        </div>
        {refreshTargets.length > 0 ? (
          <RefreshCollectionButton games={refreshTargets} />
        ) : null}
      </header>

      <section id="add" className="mt-8 scroll-mt-24">
        <PaperCard tilt="left" paperclip className="px-5 py-6 sm:px-7 sm:py-7">
          <h2 className="font-display text-ink text-xl font-semibold">Add a game</h2>
          <p className="text-ink-soft mt-1.5 text-sm">
            Search a BoardGameGeek sheet, or enter one by hand.
          </p>
          <div className="mt-5">
            <BggSearch />
          </div>
        </PaperCard>
      </section>

      {items.length > 0 ? (
        <>
          <div className="border-felt-line/60 mt-10 flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="label-mono text-paper/50 mr-1 inline-flex items-center gap-1.5 text-[0.6rem]">
                <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                Filters
              </span>
              <a
                href={buildHref(
                  { includeMissingMetadata: filters.includeMissingMetadata },
                  sort,
                )}
                className={cn("pill", !hasActiveFilters(filters) && "pill-active")}
                aria-current={!hasActiveFilters(filters) ? "true" : undefined}
              >
                All
              </a>
              {(Object.keys(FILTER_STEPS) as FilterKey[]).map((key) =>
                FILTER_STEPS[key].map((step) => {
                  const current = filters[key];
                  const active = current?.min === step.min && current?.max === step.max;
                  return (
                    <a
                      key={`${key}-${step.label}`}
                      href={buildHref(toggleStep(filters, key, step), sort)}
                      className={cn("pill", active && "pill-active")}
                      aria-current={active ? "true" : undefined}
                      title={`${FILTER_LABELS[key]} — ${step.label}`}
                    >
                      {step.label}
                    </a>
                  );
                }),
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="label-mono text-paper/50 mr-1 text-[0.6rem]">Sort</span>
              {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                <a
                  key={key}
                  href={buildHref(filters, key)}
                  className={cn("pill", sort === key && "pill-active")}
                  aria-current={sort === key ? "true" : undefined}
                >
                  {SORT_LABELS[key]}
                </a>
              ))}
            </div>
          </div>

          {visible.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((item) => (
                <CollectionCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="border-felt-line mt-8 rounded-sm border border-dashed px-6 py-12 text-center">
              <p className="font-display text-paper text-lg">
                No game matches these filters.
              </p>
              <a
                href={buildHref({ includeMissingMetadata: true }, sort)}
                className="label-mono text-brass-light mt-3 inline-block underline-offset-4 hover:underline"
              >
                View all games
              </a>
            </div>
          )}

          {visibleExpansions.length > 0 ? (
            <section className="mt-14">
              <h2 className="font-display text-paper text-xl font-semibold">
                Owned expansions
              </h2>
              <p className="text-paper/60 mt-1.5 max-w-xl text-sm leading-relaxed">
                They cannot be played on their own: when a match starts, each one is
                offered as an option on its base game, unticked by default.
              </p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleExpansions.map((item) => (
                  <CollectionCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      ) : (
        <div className="border-felt-line mt-10 rounded-sm border border-dashed px-6 py-14 text-center">
          <Library className="text-brass-light/60 mx-auto size-8" aria-hidden="true" />
          <p className="font-display text-paper mt-4 text-xl">Your shelf is empty</p>
          <p className="text-paper/60 mx-auto mt-2 max-w-sm text-sm leading-relaxed">
            Add a first game with the search above: it will then be available for your
            tournaments.
          </p>
          <a href="#add" className="btn-brass mt-6">
            Search for a game
          </a>
        </div>
      )}
    </div>
  );
}
