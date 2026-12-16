import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Library } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";
import { DURATION_LABELS, type CollectionItemSummary } from "@/lib/collection/types";

export function CollectionCard({ item }: { item: CollectionItemSummary }) {
  const meta = [item.year, item.rating ? `${item.rating.toFixed(1)}/10` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/collection/${item.id}`}
      className="group focus-visible:outline-brass-light block h-full rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <PaperCard className="flex h-full flex-col overflow-hidden">
        <div className="border-ink/10 bg-paper-shade relative aspect-[4/3] overflow-hidden border-b">
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt=""
              fill
              // Les jeux ajoutés à la main portent une URL d'image arbitraire,
              // saisie par l'utilisateur. On contourne l'optimiseur Next pour
              // elles : `remotePatterns` est volontairement restreint aux
              // domaines BoardGameGeek, et l'optimiseur refuserait les autres.
              unoptimized={item.isCustom}
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          ) : (
            <div className="text-ink/25 grid h-full place-items-center">
              <Library className="size-10" aria-hidden="true" />
            </div>
          )}

          {item.duration ? (
            <span className="label-mono border-ink/10 bg-paper/95 text-ink absolute top-3 left-3 rounded-full border px-2.5 py-1 text-[0.55rem]">
              {DURATION_LABELS[item.duration]}
            </span>
          ) : null}

          {item.isExpansion ? (
            <span className="label-mono border-brass-dark/40 bg-brass/90 text-ink absolute top-3 right-3 rounded-full border px-2.5 py-1 text-[0.55rem]">
              Extension
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-ink text-lg leading-snug font-semibold">
            {item.name}
          </h3>
          <p className="label-mono text-ink-faint mt-1.5 text-[0.6rem]">
            {meta || (item.isCustom ? "Ajouté à la main" : "—")}
          </p>

          <div className="border-ink/15 mt-auto flex items-center justify-between border-t border-dashed pt-3">
            <span className="label-mono text-ink-faint text-[0.55rem]">
              {item.optionCount > 0
                ? `${item.optionCount} réglage${item.optionCount > 1 ? "s" : ""}`
                : "Aucun réglage"}
            </span>
            <ArrowUpRight
              className="text-brass-dark size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </PaperCard>
    </Link>
  );
}
