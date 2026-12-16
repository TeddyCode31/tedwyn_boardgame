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
  title: "Ma collection",
  description: "Votre collection de jeux de société, enrichie par BoardGameGeek.",
};

type SortKey = "recent" | "name" | "rating";

const SORT_LABELS: Record<SortKey, string> = {
  recent: "Ajouts récents",
  name: "Nom (A→Z)",
  rating: "Meilleure note",
};

/**
 * Tranches proposées pour chaque critère. Des fourchettes nommées plutôt que
 * des curseurs : on filtre à table, sur téléphone, d'une main.
 */
const FILTER_STEPS: Record<FilterKey, { label: string; min: number; max: number }[]> = {
  weight: [
    { label: "Léger", min: 1, max: 2 },
    { label: "Moyen", min: 2, max: 3 },
    { label: "Exigeant", min: 3, max: 5 },
  ],
  minAge: [
    { label: "8 et +", min: 4, max: 8 },
    { label: "10 et +", min: 9, max: 12 },
    { label: "13 et +", min: 13, max: 18 },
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
  if (sort !== "recent") params.set("tri", sort);
  const query = params.toString();
  return query ? `/collection?${query}` : "/collection";
}

/** Active ou désactive une tranche : recliquer sur la tranche active l'enlève. */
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
    sorted.sort((a, b) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" }));
  } else if (sort === "rating") {
    sorted.sort((a, b) => {
      if (a.rating === null && b.rating === null)
        return a.name.localeCompare(b.name, "fr");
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
  const sort = parseSort(typeof params.tri === "string" ? params.tri : undefined);

  const items = await listCollectionItems();

  // Les extensions restent dans la collection (on sait qu'on les possède) mais
  // ne sont pas des jeux autonomes : elles sortent de la grille principale et
  // sont regroupées à part, puis proposées en option lors d'un match.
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
          <p className="label-mono text-brass-light/80">Ma collection</p>
          <h1 className="font-display text-paper mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
            La collection
          </h1>
          <p className="text-paper/65 mt-3 max-w-xl text-sm leading-relaxed">
            {items.length === 0
              ? "Votre étagère est encore vide. Cherchez un jeu pour commencer."
              : `${items.length} jeu${items.length > 1 ? "x" : ""} sur l'étagère — ${visible.length} affiché${visible.length > 1 ? "s" : ""}.`}
          </p>
        </div>
        {refreshTargets.length > 0 ? (
          <RefreshCollectionButton games={refreshTargets} />
        ) : null}
      </header>

      <section id="ajouter" className="mt-8 scroll-mt-24">
        <PaperCard tilt="left" paperclip className="px-5 py-6 sm:px-7 sm:py-7">
          <h2 className="font-display text-ink text-xl font-semibold">Ajouter un jeu</h2>
          <p className="text-ink-soft mt-1.5 text-sm">
            Cherchez une fiche BoardGameGeek, ou saisissez-la à la main.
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
                Filtres
              </span>
              <a
                href={buildHref(
                  { includeMissingMetadata: filters.includeMissingMetadata },
                  sort,
                )}
                className={cn("pill", !hasActiveFilters(filters) && "pill-active")}
                aria-current={!hasActiveFilters(filters) ? "true" : undefined}
              >
                Tous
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
              <span className="label-mono text-paper/50 mr-1 text-[0.6rem]">Tri</span>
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
                Aucun jeu ne correspond à ces filtres.
              </p>
              <a
                href={buildHref({ includeMissingMetadata: true }, sort)}
                className="label-mono text-brass-light mt-3 inline-block underline-offset-4 hover:underline"
              >
                Voir tous les jeux
              </a>
            </div>
          )}

          {visibleExpansions.length > 0 ? (
            <section className="mt-14">
              <h2 className="font-display text-paper text-xl font-semibold">
                Extensions possédées
              </h2>
              <p className="text-paper/60 mt-1.5 max-w-xl text-sm leading-relaxed">
                Elles ne se jouent pas seules : au lancement d&apos;un match, chacune
                est proposée en option sur son jeu de base, décochée par défaut.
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
          <p className="font-display text-paper mt-4 text-xl">Votre étagère est vide</p>
          <p className="text-paper/60 mx-auto mt-2 max-w-sm text-sm leading-relaxed">
            Ajoutez un premier jeu avec la recherche ci-dessus : il sera ensuite
            disponible pour vos tournois.
          </p>
          <a href="#ajouter" className="btn-brass mt-6">
            Chercher un jeu
          </a>
        </div>
      )}
    </div>
  );
}
