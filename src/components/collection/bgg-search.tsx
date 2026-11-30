"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Search, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { addBggGameToCollection } from "@/app/collection/actions";
import { ManualGameDialog } from "@/components/collection/manual-game-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

type SearchResult = {
  id: number;
  name: string;
  year: number | null;
};

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; results: SearchResult[] }
  | { status: "not_configured"; message: string }
  | { status: "error"; message: string };

const IDLE_STATE: SearchState = { status: "idle" };

export function BggSearch() {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>(IDLE_STATE);
  const [addingId, setAddingId] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setState({ status: "loading" });

      try {
        const response = await fetch(`/api/bgg/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const payload = (await response.json()) as {
          results?: SearchResult[];
          error?: string;
          code?: string;
        };

        if (!response.ok) {
          if (payload.code === "not_configured") {
            setState({
              status: "not_configured",
              message:
                payload.error ?? "La recherche BoardGameGeek n'est pas encore activée.",
            });
          } else {
            setState({
              status: "error",
              message: payload.error ?? "La recherche a échoué. Réessayez.",
            });
          }
          return;
        }

        setState({ status: "ready", results: payload.results ?? [] });
      } catch {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: "Impossible de contacter BoardGameGeek. Vérifiez votre connexion.",
        });
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  async function handleAdd(bggId: number) {
    setAddingId(bggId);
    const result = await addBggGameToCollection(bggId);
    setAddingId(null);

    if (result.ok) {
      toast.success("Jeu ajouté à votre collection.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="text-ink-faint pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              if (next.trim().length < 2) setState(IDLE_STATE);
            }}
            placeholder="Chercher un jeu sur BoardGameGeek…"
            aria-label="Rechercher un jeu BoardGameGeek"
            className="bg-paper h-12 pl-10 text-base"
            autoComplete="off"
          />
          {state.status === "loading" ? (
            <Loader2
              className="text-ink-faint absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin"
              aria-hidden="true"
            />
          ) : null}
        </div>
        <ManualGameDialog />
      </div>

      {state.status === "loading" ? (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="bg-paper-shade h-14 w-full" />
          ))}
        </div>
      ) : null}

      {state.status === "not_configured" ? (
        <div className="border-brass-dark/25 bg-paper-shade text-ink-soft flex items-start gap-3 rounded-sm border px-4 py-3 text-sm">
          <TriangleAlert
            className="text-brass-dark mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <p>{state.message}</p>
            <ManualGameDialog
              trigger={
                <Button type="button" variant="outline" size="sm">
                  Ajouter un jeu à la main
                </Button>
              }
            />
          </div>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-3 rounded-sm border px-4 py-3 text-sm"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{state.message}</p>
        </div>
      ) : null}

      {state.status === "ready" ? (
        state.results.length > 0 ? (
          <ul className="divide-ink/10 border-paper-border bg-paper divide-y overflow-hidden rounded-sm border">
            {state.results.map((result) => (
              <li
                key={result.id}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-display text-ink truncate text-base font-semibold">
                    {result.name}
                  </p>
                  <p className="label-mono text-ink-faint mt-1 text-[0.6rem]">
                    {result.year ?? "Année inconnue"}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="shrink-0 gap-1.5"
                  onClick={() => handleAdd(result.id)}
                  disabled={addingId !== null}
                >
                  {addingId === result.id ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="size-3.5" aria-hidden="true" />
                  )}
                  Ajouter
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-paper-border text-paper/60 rounded-sm border border-dashed px-4 py-6 text-center text-sm">
            Aucun jeu trouvé pour « {query.trim()} ». Essayez un autre titre.
          </p>
        )
      ) : null}

      {state.status === "idle" && query.trim().length === 0 ? (
        <p className="text-paper/50 text-xs leading-relaxed">
          Tapez au moins deux lettres. Les fiches sont mises en cache pour 30 jours.
        </p>
      ) : null}
    </div>
  );
}
