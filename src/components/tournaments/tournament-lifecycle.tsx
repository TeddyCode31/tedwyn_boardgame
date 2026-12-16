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

  // La suppression est irréversible et emporte tout l'historique des parties :
  // on exige une confirmation tapée dès qu'il y a quelque chose à perdre.
  const needsTypedConfirm = playedCount > 0;
  const canDelete = !needsTypedConfirm || deleteConfirm.trim() === "SUPPRIMER";

  async function handleDelete() {
    if (!canDelete) return;

    setPending(true);
    const result = await deleteTournament(tournamentId);
    setPending(false);

    if (result.ok) {
      setDeleteOpen(false);
      toast.success("Tournoi supprimé.");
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
          Supprimer
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Supprimer ce tournoi ?</DialogTitle>
          <DialogDescription>
            {playedCount > 0
              ? `Les ${playedCount} parties enregistrées, les joueurs et le classement seront définitivement perdus. Votre collection de jeux n'est pas affectée.`
              : "Ce tournoi et ses joueurs seront définitivement supprimés. Votre collection de jeux n'est pas affectée."}
          </DialogDescription>
        </DialogHeader>

        {needsTypedConfirm ? (
          <div className="space-y-1.5">
            <label
              htmlFor="delete-confirm"
              className="label-mono text-ink-faint block text-[0.6rem]"
            >
              Tapez SUPPRIMER pour confirmer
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
            Annuler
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
            Supprimer définitivement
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

        {deleteDialog}
      </div>
    </div>
  );
}
