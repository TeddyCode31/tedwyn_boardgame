# MeepleTable — agent notes

Mobile-first board game collection, tournament and stats app: Next.js 16 App Router,
React 19, strict TypeScript, Tailwind v4 + shadcn/ui, Supabase (Auth, Postgres, RLS),
zod, recharts, fast-xml-parser; deployed on Vercel. OpenCode loads this file directly
(CLAUDE.md fallback, no AGENTS.md at the root); edit this file, not a copy.

## Read less, look in the right place

- Locate before reading: `grep` / `glob`, then `read` with `offset` / `limit`. Do not
  open whole files, whole histories or whole docs "to be safe".
- `README.md` is the human setup guide only. `docs/original-brief.md` is archived
  (French, partly superseded): do not read it unless the user asks about the original
  brief.
- Open only the doc(s) the routing table names; stop when the question is answered.
- One task per session; state assumptions instead of re-exploring. Run the targeted test
  file first (`npx vitest run <file>`), the full gate only before declaring done.

## Where to look

| Task / symptom | Read | Code / tests |
| --- | --- | --- |
| Schema, RLS, migration, SQL function | `docs/architecture.md` (Data model), `supabase/migrations/` (authoritative) | new migration + sync `src/lib/supabase/database.types.ts` by hand |
| BGG fetch, XML parsing, cache, token, rate limits, attribution | `docs/bgg-integration.md` | `src/lib/bgg/`, `src/app/api/bgg/`, `src/app/collection/actions.ts`, `src/lib/bgg/parse.test.ts` |
| Collection filters, URL params, sorting | `docs/architecture.md` § Filters | `src/lib/collection/filters.ts`, `src/lib/collection/queries.ts` |
| Match settings merge, owned expansions, random draw | `docs/architecture.md` § Filters, expansions and draw rules | `drawablePool` in `src/lib/collection/filters.ts`; `src/lib/tournaments/draw.ts`; `src/components/tournaments/match-launcher.tsx`; `src/lib/tournaments/queries.ts` |
| Tournament stats and standings | `src/lib/tournaments/tournaments.test.ts` (pins the numbers) | `src/lib/tournaments/stats.ts`, `src/components/tournaments/stats-charts.tsx` |
| Auth, redirects, middleware, error slugs | `docs/architecture.md` § Auth and routing | `src/proxy.ts`, `src/lib/supabase/middleware.ts`, `src/app/auth/callback/route.ts`, `src/lib/auth/errors.ts` |
| Trends (app + BGG hot) | `docs/architecture.md` § Anonymous trends, `docs/bgg-integration.md` § Caching | `src/lib/trends/queries.ts`, `src/components/trends/` |
| UI, design tokens, no dark mode | `docs/architecture.md` § UI, `src/app/globals.css` | `src/components/design/`, `src/components/ui/` |
| Known bugs / regressions | `docs/backlog.md` | — |
| Setup, env vars, Supabase/Vercel consoles | `README.md` | — |

## Commands

- `npm run dev` / `npm run build` / `npm run start` — dev, production build, compiled app.
- `npm run lint` / `npm run typecheck` / `npm run format:check` — quality gates.
- `npm test` — Vitest unit tests (BGG parsing, stats, draw, filters, auth errors).
- `npm run test:e2e` — Playwright journey (needs Supabase + service-role key).
- `npm run db:test` — pgTAP RLS tests (`supabase test db`).
- `npm run db:types` — regenerate `src/lib/supabase/database.types.ts`.

Before declaring a change done, run `npm run build && npm test`. Dependencies are already
installed in `node_modules`: do not run `npm install` or `npm ci` (keep the lockfile
untouched). Schema changes are handed over as ready-to-paste, idempotent SQL for the
Supabase SQL editor, applied *before* the matching code.

## Six invariants

1. **RLS is the authorisation boundary.** Every table has RLS enabled; never widen a policy
   for convenience. Cross-user trends go only through `SECURITY DEFINER`
   `trending_app_games`, which returns anonymous counters. Server Actions also re-check
   auth/ownership (and filter `owner_id`) as a second layer.
2. **Secrets stay server-side.** `SUPABASE_SERVICE_ROLE_KEY` and `BGG_API_TOKEN` are
   server-only, never in client components or `NEXT_PUBLIC_*`. The service-role client
   writes only the shared board game catalog cache.
3. **Validate every boundary with zod.** Server Action inputs, forms, env values and BGG
   XML/responses are parsed and validated. No unjustified `any`.
4. **No dark mode.** `.dark` is never applied; do not add `dark:` utilities. Colours, fonts
   and shadows are tokens in `src/app/globals.css` — never hard-code them. Components on
   paper surfaces set explicit ink/paper colours (see `ui/button.tsx`).
5. **English UI, DD/MM/YYYY dates.** `lang="en"`, `locale: "en_GB"`, `formatDate()` yields
   DD/MM/YYYY, `localeCompare(..., "en")` sorts. All copy, errors, comments and identifiers
   are English. Historic `"Oui"/"Non"` match settings are mapped at display time in
   `match-card.tsx`; keep that mapping and do not rewrite stored history.
6. **`src/proxy.ts` is the middleware** (Next.js 16 rename). Its matcher covers all routes
   except static assets; session refresh and redirects live in
   `src/lib/supabase/middleware.ts`. Public routes: `/`, `/login`, `/about`, `/auth/*`.
   Auth errors use `?error=<slug>&detail=...` (`invalid-link`, `google`,
   `incomplete-callback`, `configuration`).

## File layout

- `src/app/` — App Router pages, Server Actions (`actions.ts`), auth callback, BGG proxies
  under `api/bgg/`.
- `src/lib/bgg/` — isolated BGG module: `BggClient` seam, HTTP queue/backoff, XML parsers,
  cache helpers. Mock `bggClient`; never call BGG from components.
- `src/lib/collection/` — filters (single predicate), queries, types.
- `src/lib/tournaments/` — queries, stats (`stats.ts`), draw, player colours, types.
- `src/lib/trends/` — anonymous app trends and cached BGG hot list.
- `src/lib/supabase/` — browser/server/admin clients, middleware helper, hand-maintained
  `database.types.ts`.
- `src/components/` — `collection/`, `tournaments/`, `layout/`, `design/` (index-card
  signature components), `trends/`, `ui/` (shadcn).
- `supabase/` — `migrations/` (authoritative, applied in filename order, idempotent),
  `seed.sql`, `tests/rls.test.sql`. `e2e/` — Playwright setup + tournament spec.
- `docs/` — `architecture.md` (why + boundaries), `bgg-integration.md`, `backlog.md`
  (open bugs), `original-brief.md` (archived, do not read).

## What NOT to do

- Do not edit applied migrations for schema changes; add a new idempotent migration and keep
  `database.types.ts` in sync by hand.
- Do not call BoardGameGeek per render or from the browser: use the `games` cache (30 days),
  hot fetch cache (1 hour), and auth-guarded proxies; keep BGG requests sequential.
- Do not duplicate filter logic: grid, match picker and draw use `matchesFilters` /
  `drawablePool`. Expansions are never drawn and default to `"No"`.
- Do not drop `collection_items.legacy_duration` without explicit owner approval.
- Do not rename URL params (`sort`, `includeMissing`, `weight`, `age`, `time`) or auth error
  slugs back to French.
- Do not use an ORM, commit secrets/`.env.local`, or translate historic-settings keys.
- Keep the brand "MeepleTable" (one word, two capitals) and the "Powered by BGG" attribution
  near BGG data; do not include "BGG" in the app name.
