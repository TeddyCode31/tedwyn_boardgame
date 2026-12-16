"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { refreshGameCache } from "@/app/collection/actions";

export type RefreshTarget = {
  bggId: number;
  name: string;
};

/**
 * Refreshes BoardGameGeek sheets of the collection one game at a time.
 *
 * Sequential on purpose: BGG asks for serialised calls, and a single Server
 * Action looping over a whole collection could hit the request timeout. Each
 * call also skips sheets that are already fresh and complete.
 */
export function RefreshCollectionButton({ games }: { games: RefreshTarget[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(
    null,
  );

  async function handleRefresh() {
    if (pending || games.length === 0) return;

    setPending(true);
    setProgress({ current: 0, total: games.length });

    let refreshed = 0;
    const failures: string[] = [];
    let fatalError: string | null = null;

    for (const [index, game] of games.entries()) {
      setProgress({ current: index + 1, total: games.length });

      try {
        const result = await refreshGameCache(game.bggId);
        if (result.ok) {
          if (result.status === "refreshed") refreshed += 1;
        } else {
          failures.push(game.name);
          if (result.fatal) {
            fatalError = result.error;
            break;
          }
        }
      } catch {
        failures.push(game.name);
      }
    }

    setPending(false);
    setProgress(null);

    if (fatalError) {
      toast.error(fatalError);
    } else if (refreshed === 0 && failures.length === 0) {
      toast.success("All game sheets are already up to date.");
    } else if (failures.length === 0) {
      toast.success(
        `Refreshed ${refreshed} game sheet${refreshed > 1 ? "s" : ""} from BoardGameGeek.`,
      );
    } else if (refreshed > 0) {
      toast.error(
        `Refreshed ${refreshed} sheet${refreshed > 1 ? "s" : ""}, but could not refresh: ${failures.join(", ")}.`,
      );
    } else {
      toast.error(`Could not refresh: ${failures.join(", ")}.`);
    }

    if (refreshed > 0) router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <button
        type="button"
        onClick={handleRefresh}
        disabled={pending || games.length === 0}
        className="btn-brass disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <RefreshCw className="size-3.5" aria-hidden="true" />
        )}
        Refresh from BoardGameGeek
      </button>
      <p
        role="status"
        aria-live="polite"
        className="label-mono text-paper/50 text-[0.55rem]"
      >
        {pending && progress
          ? `Refreshing ${progress.current} / ${progress.total}…`
          : "Updates complexity, minimum age and playing time."}
      </p>
    </div>
  );
}
