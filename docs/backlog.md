# Backlog — known bugs

Open items reported by the owner (last updated 2026-12-24). Check here before
investigating a reported bug. Keep entries short: symptom, then the likely area to inspect
first. Close with `[x]` and a one-line resolution instead of deleting.

- [ ] **Second match right after a match** — after creating a match, starting another one
  immediately fails; the collection filters also stop working in that flow.
  Likely area: `src/components/tournaments/match-launcher.tsx`,
  `src/app/tournaments/actions.ts`, `src/lib/collection/filters.ts`,
  `src/lib/collection/queries.ts`.
- [ ] **Expansions missing from tournament match settings** — when a game is launched in a
  tournament, its owned expansions do not appear among the drawn/toggleable settings.
  Likely area: `listCollectionGamesForMatch` in `src/lib/tournaments/queries.ts`
  (`source: "expansion"`), `drawSettings` in `src/lib/tournaments/draw.ts`, and the
  tournament match pages. See `docs/architecture.md` § Filters, expansions and draw rules.
