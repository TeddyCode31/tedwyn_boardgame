"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Handshake, Loader2, Pencil, Play, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { deleteMatch, finishMatch, updateMatch } from "@/app/tournaments/actions";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateFR } from "@/lib/format";
import { playerBgClass, playerColorVar } from "@/lib/tournaments/player-colors";
import type { TournamentMatch, TournamentPlayer } from "@/lib/tournaments/types";
import { cn } from "@/lib/utils";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function playerIndex(players: TournamentPlayer[], playerId: string): number {
  return Math.max(
    0,
    players.findIndex((player) => player.id === playerId),
  );
}

function SettingsChips({ settings }: { settings: Record<string, string> }) {
  const entries = Object.entries(settings);
  if (entries.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {entries.map(([label, value]) => (
        <span
          key={label}
          className="border-ink/12 bg-paper-shade/70 text-ink-soft rounded-full border px-2 py-0.5 text-[0.65rem]"
        >
          {label} : <strong className="text-ink font-semibold">{value}</strong>
        </span>
      ))}
    </div>
  );
}

export function MatchCard({
  match,
  players,
  readOnly,
}: {
  match: TournamentMatch;
  players: TournamentPlayer[];
  readOnly?: boolean;
}) {
  const [pendingWinner, setPendingWinner] = useState<string | null>(null);
  const router = useRouter();

  const winner = players.find((player) => player.id === match.winnerPlayerId) ?? null;

  async function handleFinish(winnerPlayerId: string | null) {
    setPendingWinner(winnerPlayerId ?? "draw");
    const result = await finishMatch(match.id, winnerPlayerId);
    setPendingWinner(null);

    if (result.ok) {
      toast.success(winnerPlayerId ? "Victoire enregistrée." : "Égalité enregistrée.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <li
      className={cn(
        "rounded-sm border px-4 py-4",
        match.isFinished ? "border-ink/10 bg-paper" : "border-brass-dark/40 bg-brass/10",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label-mono text-ink-faint text-[0.55rem]">
            {formatDateFR(match.playedAt)}
            {match.isFinished ? "" : " · en cours"}
          </p>
          <p className="font-display text-ink mt-1 truncate text-base font-semibold">
            {match.gameName}
          </p>
          <SettingsChips settings={match.settings} />
        </div>

        <div className="flex items-center gap-2">
          {match.isFinished ? (
            winner ? (
              <span className="border-ink/15 bg-paper-shade text-ink inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold">
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor: playerColorVar(playerIndex(players, winner.id)),
                  }}
                  aria-hidden="true"
                />
                {winner.displayName}
              </span>
            ) : (
              <span className="border-ink/15 bg-paper-shade text-ink-soft inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
                <Handshake className="size-3.5" aria-hidden="true" />
                Égalité
              </span>
            )
          ) : (
            <span className="label-mono border-brass-dark/40 bg-paper text-brass-dark inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.55rem]">
              <Play className="size-3" aria-hidden="true" />À clôturer
            </span>
          )}

          {!readOnly ? <EditMatchDialog match={match} players={players} /> : null}
        </div>
      </div>

      {!match.isFinished && !readOnly ? (
        <div className="mt-4">
          <p className="label-mono text-ink-faint mb-2 flex items-center gap-1.5 text-[0.55rem]">
            <Trophy className="text-brass-dark size-3.5" aria-hidden="true" />
            Qui a gagné ?
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {players.map((player, index) => (
              <button
                key={player.id}
                type="button"
                onClick={() => handleFinish(player.id)}
                disabled={pendingWinner !== null}
                className={cn(
                  "text-paper focus-visible:outline-brass-dark flex items-center justify-center gap-2 rounded-sm px-3 py-3 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                  playerBgClass(index),
                )}
              >
                {pendingWinner === player.id ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                {player.displayName}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleFinish(null)}
              disabled={pendingWinner !== null}
              className="border-ink/20 bg-paper text-ink-soft hover:bg-paper-shade focus-visible:outline-brass-dark flex items-center justify-center gap-2 rounded-sm border px-3 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            >
              {pendingWinner === "draw" ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Handshake className="size-4" aria-hidden="true" />
              )}
              Égalité
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function EditMatchDialog({
  match,
  players,
}: {
  match: TournamentMatch;
  players: TournamentPlayer[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [playedAt, setPlayedAt] = useState(match.playedAt);
  const [outcome, setOutcome] = useState<string>(
    !match.isFinished ? "pending" : (match.winnerPlayerId ?? "draw"),
  );
  const router = useRouter();

  async function handleSave() {
    setPending(true);
    const winnerPlayerId = outcome === "pending" || outcome === "draw" ? null : outcome;
    const isFinished = outcome !== "pending";

    const result = await updateMatch(match.id, {
      playedAt,
      winnerPlayerId,
      isFinished,
    });
    setPending(false);

    if (result.ok) {
      toast.success("Match corrigé.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleDelete() {
    setPending(true);
    const result = await deleteMatch(match.id);
    setPending(false);

    if (result.ok) {
      toast.success("Match supprimé.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Corriger le match ${match.gameName}`}
          className="text-ink-faint hover:text-ink"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Corriger le match</DialogTitle>
          <DialogDescription>
            {match.gameName} — modifiez la date ou le résultat, ou supprimez la partie.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label
              htmlFor={`match-date-${match.id}`}
              className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]"
            >
              Date
            </label>
            <Input
              id={`match-date-${match.id}`}
              type="date"
              value={playedAt}
              max={todayISO()}
              onChange={(event) => setPlayedAt(event.target.value)}
              className="bg-paper font-mono"
            />
          </div>

          <div>
            <span className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]">
              Résultat
            </span>
            <Select value={outcome} onValueChange={setOutcome}>
              <SelectTrigger className="bg-paper w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Match en cours</SelectItem>
                <SelectItem value="draw">Égalité</SelectItem>
                {players.map((player) => (
                  <SelectItem key={player.id} value={player.id}>
                    Victoire de {player.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleDelete}
            disabled={pending}
            className="text-destructive hover:bg-destructive/10 gap-1.5"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Supprimer
          </Button>
          <Button type="button" onClick={handleSave} disabled={pending}>
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
