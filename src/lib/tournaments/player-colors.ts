/** Couleurs de joueurs (tokens CSS, utilisables en style inline et en classes). */
export const PLAYER_COLOR_VARS = [
  "var(--player-1)",
  "var(--player-2)",
  "var(--player-3)",
  "var(--player-4)",
  "var(--player-5)",
  "var(--player-6)",
  "var(--player-7)",
  "var(--player-8)",
] as const;

export const PLAYER_BG_CLASSES = [
  "bg-player-1-ink",
  "bg-player-2-ink",
  "bg-player-3-ink",
  "bg-player-4-ink",
  "bg-player-5-ink",
  "bg-player-6-ink",
  "bg-player-7-ink",
  "bg-player-8-ink",
] as const;

export const PLAYER_TEXT_CLASSES = [
  "text-player-1",
  "text-player-2",
  "text-player-3",
  "text-player-4",
  "text-player-5",
  "text-player-6",
  "text-player-7",
  "text-player-8",
] as const;

export function playerColorVar(index: number): string {
  return PLAYER_COLOR_VARS[index % PLAYER_COLOR_VARS.length];
}

export function playerBgClass(index: number): string {
  return PLAYER_BG_CLASSES[index % PLAYER_BG_CLASSES.length];
}
