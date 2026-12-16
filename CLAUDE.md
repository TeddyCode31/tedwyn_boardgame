# MeepleTable — agent notes

MeepleTable is a mobile-first board game collection, tournament and stats app: Next.js 16
App Router, React 19, strict TypeScript, Tailwind v4 + shadcn/ui, Supabase (Auth, Postgres,
RLS), zod, recharts, fast-xml-parser; deployed on Vercel. Read `docs/architecture.md` and
`docs/bgg-integration.md` before touching those areas; human setup is in `README.md`.

## Commands

- `npm run dev` / `npm run build` / `npm run start` — dev, production build, compiled app.
- `npm run lint` / `npm run typecheck` / `npm run format:check` — quality gates.
- `npm test` — Vitest unit tests (BGG parsing, stats, draw, filters).
- `npm run test:e2e` — Playwright journey (needs Supabase + service-role key).
- `npm run db:test` — pgTAP RLS tests (`supabase test db`).
- `npm run db:types` — regenerate `src/lib/supabase/database.types.ts`.

Before declaring a change done, run `npm run build && npm test`. In this owner setup
dependencies are intentionally absent locally: do not run `npm install` or `npm ci`; push a
branch and use the Vercel preview build as the gate. Schema changes are handed over as
ready-to-paste, idempotent SQL for the Supabase SQL editor, applied *before* the matching code.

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
- `docs/` — `original-brief.md` (archived brief), architecture and BGG notes.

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
