"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { playerColorVar } from "@/lib/tournaments/player-colors";
import type { GameBreakdownRow } from "@/lib/tournaments/stats";
import type { TournamentPlayer } from "@/lib/tournaments/types";

export function WinsByGameChart({
  players,
  rows,
}: {
  players: TournamentPlayer[];
  rows: GameBreakdownRow[];
}) {
  const data = rows.map((row) => {
    const entry: Record<string, string | number> = { game: row.gameName };
    for (const player of players) {
      entry[player.id] = row.winsByPlayer[player.id] ?? 0;
    }
    return entry;
  });

  if (data.length === 0) {
    return (
      <p className="border-ink/20 text-ink-soft rounded-sm border border-dashed px-4 py-10 text-center text-sm">
        No finished match yet: the chart will appear after the first result.
      </p>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--paper-line)" />
          <XAxis
            dataKey="game"
            tick={{ fill: "var(--ink-soft)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--paper-border)" }}
            interval={0}
            angle={data.length > 4 ? -20 : 0}
            textAnchor={data.length > 4 ? "end" : "middle"}
            height={data.length > 4 ? 60 : 30}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--ink-faint)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--paper-shade)" }}
            contentStyle={{
              backgroundColor: "var(--paper)",
              border: "1px solid var(--paper-border)",
              borderRadius: 3,
              fontSize: 12,
              color: "var(--ink)",
            }}
            labelStyle={{ color: "var(--ink)", fontWeight: 600 }}
            formatter={(value, name) => {
              const wins = typeof value === "number" ? value : Number(value ?? 0);
              const label =
                players.find((player) => player.id === name)?.displayName ?? String(name);
              return [`${wins} win${wins === 1 ? "" : "s"}`, label];
            }}
          />
          <Legend
            formatter={(value: string) =>
              players.find((player) => player.id === value)?.displayName ?? value
            }
            wrapperStyle={{ fontSize: 12 }}
          />
          {players.map((player, index) => (
            <Bar
              key={player.id}
              dataKey={player.id}
              stackId="wins"
              fill={playerColorVar(index)}
              radius={index === players.length - 1 ? [3, 3, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GameFilter({
  players,
  rows,
}: {
  players: TournamentPlayer[];
  rows: GameBreakdownRow[];
}) {
  const [selected, setSelected] = useState<string>(rows[0]?.gameKey ?? "");

  const row = useMemo(
    () => rows.find((candidate) => candidate.gameKey === selected) ?? null,
    [rows, selected],
  );

  if (rows.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <label
          htmlFor="game-filter"
          className="label-mono text-ink-faint mb-1.5 block text-[0.6rem]"
        >
          Breakdown for one game
        </label>
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger id="game-filter" className="bg-paper w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {rows.map((candidate) => (
              <SelectItem key={candidate.gameKey} value={candidate.gameKey}>
                {candidate.gameName} ({candidate.total})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {row ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {players.map((player, index) => {
            const wins = row.winsByPlayer[player.id] ?? 0;
            const share = row.total > 0 ? Math.round((wins / row.total) * 100) : 0;

            return (
              <li
                key={player.id}
                className="border-ink/10 bg-paper-shade/50 rounded-sm border px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink flex items-center gap-2 text-sm font-semibold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: playerColorVar(index) }}
                      aria-hidden="true"
                    />
                    {player.displayName}
                  </span>
                  <span className="text-ink font-mono text-sm font-bold">{wins}</span>
                </div>
                <div className="bg-ink/10 mt-2 h-1.5 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${share}%`,
                      backgroundColor: playerColorVar(index),
                    }}
                  />
                </div>
                <p className="text-ink-faint mt-1 text-[0.6rem]">
                  {share}% of matches on this game
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}

      {row && row.draws > 0 ? (
        <p className="text-ink-faint text-xs">
          {row.draws} draw{row.draws === 1 ? "" : "s"} for {row.gameName}.
        </p>
      ) : null}
    </div>
  );
}
