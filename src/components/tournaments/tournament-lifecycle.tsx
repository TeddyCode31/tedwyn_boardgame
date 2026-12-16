"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Flag, Loader2, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import {
  closeTournament,
  deleteTournament,
  extendTournament,
} from "@/app/tournaments/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function TournamentLifecycle({
  tournamentId,
  targetGames,
  playedCount,
  status,
  winnerNames,
}: {
  tournamentId: string;
  targetGames: number;
  playedCount: number;
  status: "active" | "finished";
  winnerNames: string[];
}) {
  const [pending, setPending] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [newTarget, setNewTarget] = useState(String(targetGames + 5));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const router = useRouter();

  const targetReached = playedCount >= targetGames;

  // Deletion is irreversible and wipes the whole match history: a typed
  // confirmation is required as soon as there is something to lose.
  const needsTypedConfirm = playedCount > 0;
  const canDelete = !needsTypedConfirm || deleteConfirm.trim() === "DELETE";

  async function handleDelete() {
    if (!canDelete) return;

    setPending(true);
    const result = await deleteTournament(tournamentId);
    setPending(false);

    if (result.ok) {
      setDeleteOpen(false);
      toast.success("Tournament deleted.");
      router.push("/tournaments");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleClose() {
    setPending(true);
    const result = await closeTournament(tournamentId);
    setPending(false);

    if (result.ok) {
      toast.success("Tournament closed. The honours board is locked in.");
      setCloseOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleExtend() {
    const parsed = Number.parseInt(newTarget, 10);
    if (!Number.isInteger(parsed) || parsed <= targetGames) {
      toast.error(`Enter a number greater than ${targetGames}.`);
      return;
    }

    setPending(true);
    const result = await extendTournament(tournamentId, parsed);
    setPending(false);

    if (result.ok) {
      toast.success(`Tournament extended to ${parsed} matches.`);
      setExtendOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  const deleteDialog = (
    <Dialog
      open={deleteOpen}
      onOpenChange={(open) => {
        setDeleteOpen(open);
        if (!open) setDeleteConfirm("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm" className="gap-1.5">
          <Trash2 className="size-3.5" aria-hidden="true" />
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete this tournament?</DialogTitle>
          <DialogDescription>
            {playedCount > 0
              ? `The ${playedCount} recorded match${playedCount === 1 ? "" : "es"}, the players and the standings will be permanently lost. Your game collection is not affected.`
              : "This tournament and its players will be permanently deleted. Your game collection is not affected."}
          </DialogDescription>
        </DialogHeader>

        {needsTypedConfirm ? (
          <div className="space-y-1.5">
            <label
              htmlFor="delete-confirm"
              className="label-mono text-ink-faint block text-[0.6rem]"
            >
              Type DELETE to confirm
            </label>
            <Input
              id="delete-confirm"
              value={deleteConfirm}
              onChange={(event) => setDeleteConfirm(event.target.value)}
              autoComplete="off"
              className="bg-paper font-mono"
            />
          </div>
        ) : null}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setDeleteOpen(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={pending || !canDelete}
            className="gap-1.5"
          >
            {pending ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            Delete permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  if (status === "finished") {
    return (
      <div className="border-brass-dark/30 bg-brass/10 rounded-sm border px-4 py-4">
        <p className="label-mono text-brass-dark flex items-center gap-1.5 text-[0.6rem]">
          <Trophy className="size-3.5" aria-hidden="true" />
          Tournament closed
        </p>
        <p className="font-display text-ink mt-1.5 text-lg font-semibold">
          {winnerNames.length > 0
            ? `Winner${winnerNames.length > 1 ? "s" : ""}: ${winnerNames.join(", ")}`
            : "No winner declared"}
        </p>
        <p className="text-ink-soft mt-1 text-xs">
          The tournament remains available in read-only mode.
        </p>
        <div className="mt-3">{deleteDialog}</div>
      </div>
    );
  }

  return (
    <div
      className={
        targetReached
          ? "border-brass-dark/40 bg-brass/10 rounded-sm border px-4 py-4"
          : "border-ink/10 bg-paper-shade/50 rounded-sm border px-4 py-4"
      }
    >
      <p className="label-mono text-ink-faint flex items-center gap-1.5 text-[0.6rem]">
        <Flag className="text-brass-dark size-3.5" aria-hidden="true" />
        {targetReached ? "Target reached" : "Tournament management"}
      </p>
      <p className="text-ink-soft mt-1.5 text-sm">
        {targetReached
          ? `${playedCount} of ${targetGames} matches: you can close the tournament or extend it.`
          : `${playedCount} of ${targetGames} matches. You can extend or close it whenever you like.`}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
          <DialogTrigger asChild>
            <Button
              variant={targetReached ? "default" : "outline"}
              size="sm"
              className="gap-1.5"
            >
              <Trophy className="size-3.5" aria-hidden="true" />
              Close tournament
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Close this tournament?</DialogTitle>
              <DialogDescription>
                The standings will be locked in and the tournament will become
                read-only. You can still extend it later.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCloseOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button onClick={handleClose} disabled={pending}>
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5">
              <CalendarPlus className="size-3.5" aria-hidden="true" />
              Extend
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Extend the tournament</DialogTitle>
              <DialogDescription>
                Increase the number of planned matches. The tournament stays active.
              </DialogDescription>
            </DialogHeader>
            <div>
              <label
                htmlFor="new-target"
                className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]"
              >
                New planned matches
              </label>
              <Input
                id="new-target"
                type="number"
                min={targetGames + 1}
                max={200}
                value={newTarget}
                onChange={(event) => setNewTarget(event.target.value)}
                className="bg-paper font-mono"
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setExtendOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button onClick={handleExtend} disabled={pending}>
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Extend
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {deleteDialog}
      </div>
    </div>
  );
}
