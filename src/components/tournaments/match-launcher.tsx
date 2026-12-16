"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Dices, Loader2, Play, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { createMatch } from "@/app/tournaments/actions";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  matchesFilters,
  type FilterKey,
  type GameFilters,
} from "@/lib/collection/filters";
import { drawGame, drawSettings } from "@/lib/tournaments/draw";
import { playerColorVar } from "@/lib/tournaments/player-colors";
import type { CollectionGameForMatch } from "@/lib/tournaments/types";
import { cn } from "@/lib/utils";

/** Mêmes tranches que la grille de collection. */
const STEPS: { key: FilterKey; label: string; min: number; max: number }[] = [
  { key: "weight", label: "Léger", min: 1, max: 2 },
  { key: "weight", label: "Exigeant", min: 3, max: 5 },
  { key: "playingTime", label: "< 30 min", min: 5, max: 30 },
  { key: "playingTime", label: "30–60 min", min: 31, max: 60 },
  { key: "playingTime", label: "> 60 min", min: 61, max: 240 },
];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function MatchLauncher({
  tournamentId,
  games,
  disabled,
}: {
  tournamentId: string;
  games: CollectionGameForMatch[];
  disabled?: boolean;
}) {
  const [filters, setFilters] = useState<GameFilters>({
    includeMissingMetadata: true,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [playedAt, setPlayedAt] = useState(todayISO());
  const [pending, setPending] = useState(false);
  const router = useRouter();

  // Même prédicat que la grille de collection : le tirage au sort ne peut pas
  // proposer un jeu que les filtres viennent d'écarter.
  const filtered = useMemo(
    () => games.filter((game) => matchesFilters(game, filters)),
    [games, filters],
  );

  const selected = games.find((game) => game.id === selectedId) ?? null;
  const activeCount = [filters.weight, filters.minAge, filters.playingTime].filter(
    Boolean,
  ).length;

  function applyGame(game: CollectionGameForMatch) {
    setSelectedId(game.id);
    setSettings(drawSettings(game.options));
  }

  function handleDraw() {
    const game = drawGame(games, filters);
    if (!game) {
      toast.error("Aucun jeu ne correspond à ces filtres.");
      return;
    }
    applyGame(game);
  }

  function updateSetting(label: string, value: string) {
    setSettings((current) => ({ ...current, [label]: value }));
  }

  async function handleStart() {
    if (!selected) {
      toast.error("Choisissez d'abord un jeu.");
      return;
    }

    setPending(true);
    const result = await createMatch({
      tournamentId,
      collectionItemId: selected.id,
      settings,
      playedAt,
    });
    setPending(false);

    if (result.ok) {
      toast.success("Match lancé. Désignez le vainqueur en un clic.");
      setSelectedId(null);
      setSettings({});
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  if (games.length === 0) {
    return (
      <p className="border-ink/20 text-ink-soft rounded-sm border border-dashed px-4 py-6 text-center text-sm">
        Votre collection est vide. Ajoutez un jeu pour lancer un match.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label-mono text-ink-faint mr-1 text-[0.6rem]">Filtres</span>
        <button
          type="button"
          className={cn("pill", !activeCount && "pill-active")}
          onClick={() => setFilters({ includeMissingMetadata: true })}
          aria-pressed={!activeCount}
        >
          Tous
        </button>
        {STEPS.map(({ key, label, min, max }) => {
          const current = filters[key];
          const active = current?.min === min && current?.max === max;
          return (
            <button
              key={`${key}-${label}`}
              type="button"
              className={cn("pill", active && "pill-active")}
              onClick={() =>
                setFilters((previous) => ({
                  ...previous,
                  [key]: active ? undefined : { min, max },
                }))
              }
              aria-pressed={active}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label
            htmlFor="match-game"
            className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]"
          >
            Jeu du match
          </label>
          <Select
            value={selectedId ?? undefined}
            onValueChange={(value) => {
              const game = games.find((candidate) => candidate.id === value);
              if (game) applyGame(game);
            }}
          >
            <SelectTrigger id="match-game" className="bg-paper h-11 w-full">
              <SelectValue placeholder="Choisir un jeu de la collection" />
            </SelectTrigger>
            <SelectContent>
              {filtered.length === 0 ? (
                <div className="text-ink-faint px-3 py-4 text-center text-sm">
                  Aucun jeu pour cette durée.
                </div>
              ) : (
                filtered.map((game) => (
                  <SelectItem key={game.id} value={game.id}>
                    {game.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-11 gap-2"
          onClick={handleDraw}
        >
          <Dices className="size-4" aria-hidden="true" />
          Tirer au sort
        </Button>
      </div>

      {selected ? (
        <div className="border-ink/10 bg-paper-shade/50 rounded-sm border px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-ink text-base font-semibold">
              {selected.name}
            </p>
            <span className="label-mono text-ink-faint text-[0.55rem]">
              Réglages du match
            </span>
          </div>

          {selected.options.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {selected.options.map((option) => (
                <div key={option.label} className="space-y-1.5">
                  <span className="text-ink-soft flex items-center gap-1.5 text-xs font-semibold">
                    {option.label}
                    {option.source === "expansion" ? (
                      <span className="label-mono border-brass-dark/40 text-brass-dark rounded-full border px-1.5 py-0.5 text-[0.5rem]">
                        Extension
                      </span>
                    ) : null}
                  </span>
                  {option.kind === "boolean" ? (
                    <div className="flex gap-2">
                      {["Oui", "Non"].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => updateSetting(option.label, value)}
                          aria-pressed={settings[option.label] === value}
                          className={cn(
                            "pill flex-1 justify-center",
                            settings[option.label] === value && "pill-active",
                          )}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Select
                      value={settings[option.label] ?? option.choices[0]}
                      onValueChange={(value) => updateSetting(option.label, value)}
                    >
                      <SelectTrigger className="bg-paper h-9 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {option.choices.map((choice) => (
                          <SelectItem key={choice} value={choice}>
                            {choice}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-ink-faint mt-2 text-xs">
              Ce jeu n&apos;a pas de réglage optionnel.
            </p>
          )}

          <div className="border-ink/15 mt-4 flex flex-wrap items-end gap-3 border-t border-dashed pt-4">
            <div>
              <label
                htmlFor="match-date"
                className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]"
              >
                Date de la partie
              </label>
              <input
                id="match-date"
                type="date"
                value={playedAt}
                max={todayISO()}
                onChange={(event) => setPlayedAt(event.target.value)}
                className="border-input bg-paper text-ink h-9 rounded-md border px-3 font-mono text-xs"
              />
            </div>
            <Button
              type="button"
              onClick={handleStart}
              disabled={pending || disabled}
              className="gap-2"
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
              Lancer le match
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                if (selected) applyGame(selected);
              }}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retirer les réglages
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {Object.entries(settings).map(([label, value], index) => (
              <span
                key={label}
                className="border-ink/15 bg-paper text-ink-soft inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem]"
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: playerColorVar(index) }}
                  aria-hidden="true"
                />
                {label} : <strong className="text-ink font-semibold">{value}</strong>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
