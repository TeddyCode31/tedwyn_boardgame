"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Flag, Loader2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { closeTournament, extendTournament } from "@/app/tournaments/actions";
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
  const router = useRouter();

  const targetReached = playedCount >= targetGames;

  async function handleClose() {
    setPending(true);
    const result = await closeTournament(tournamentId);
    setPending(false);

    if (result.ok) {
      toast.success("Tournoi clôturé. Le palmarès est figé.");
      setCloseOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleExtend() {
    const parsed = Number.parseInt(newTarget, 10);
    if (!Number.isInteger(parsed) || parsed <= targetGames) {
      toast.error(`Indiquez un nombre supérieur à ${targetGames}.`);
      return;
    }

    setPending(true);
    const result = await extendTournament(tournamentId, parsed);
    setPending(false);

    if (result.ok) {
      toast.success(`Tournoi prolongé à ${parsed} parties.`);
      setExtendOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  if (status === "finished") {
    return (
      <div className="border-brass-dark/30 bg-brass/10 rounded-sm border px-4 py-4">
        <p className="label-mono text-brass-dark flex items-center gap-1.5 text-[0.6rem]">
          <Trophy className="size-3.5" aria-hidden="true" />
          Tournoi clôturé
        </p>
        <p className="font-display text-ink mt-1.5 text-lg font-semibold">
          {winnerNames.length > 0
            ? `Vainqueur${winnerNames.length > 1 ? "s" : ""} : ${winnerNames.join(", ")}`
            : "Aucun vainqueur désigné"}
        </p>
        <p className="text-ink-soft mt-1 text-xs">
          Le tournoi reste consultable en lecture seule.
        </p>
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
        {targetReached ? "Objectif atteint" : "Gestion du tournoi"}
      </p>
      <p className="text-ink-soft mt-1.5 text-sm">
        {targetReached
          ? `${playedCount} parties sur ${targetGames} : vous pouvez clôturer le tournoi ou prolonger l'aventure.`
          : `${playedCount} parties sur ${targetGames}. Vous pouvez prolonger ou clôturer quand vous voulez.`}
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
              Clôturer le tournoi
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Clôturer le tournoi ?</DialogTitle>
              <DialogDescription>
                Le classement sera figé et le tournoi passera en lecture seule. Vous
                pourrez toujours le prolonger plus tard.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCloseOpen(false)}
                disabled={pending}
              >
                Annuler
              </Button>
              <Button onClick={handleClose} disabled={pending}>
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Clôturer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5">
              <CalendarPlus className="size-3.5" aria-hidden="true" />
              Prolonger
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Prolonger le tournoi</DialogTitle>
              <DialogDescription>
                Augmentez le nombre de parties prévues. Le tournoi reste actif.
              </DialogDescription>
            </DialogHeader>
            <div>
              <label
                htmlFor="new-target"
                className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]"
              >
                Nouvelles parties prévues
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
                Annuler
              </Button>
              <Button onClick={handleExtend} disabled={pending}>
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Prolonger
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
