# Architecture

Why the data model and boundaries are shaped this way. `supabase/migrations/` is
authoritative for columns, constraints and policies; do not duplicate DDL here.

## Data model rationale

- **Profiles.** One row per `auth.users` user, created by the `handle_new_user` trigger;
  `display_name` falls back to metadata, email local part, or `"Player"`. Users read/update
  only their own row.
- **Shared game catalog (`games`).** BoardGameGeek sheet cache shared by signed-in users.
  Authenticated read, no write policy: only the service-role client writes it. Sheets
  refresh after 30 days (`cached_at`) or when filter metadata is missing. Metadata columns
  (`type`, `weight`, `min_age`, `min_playtime`, `max_playtime`) are nullable/additive;
  unrated BGG weight `0` is stored as `NULL`.
- **Expansion links (`game_expansions`).** Many-to-many `(expansion_bgg_id, base_bgg_id)`
  (one expansion can link to several base games). No FK to `games`: BGG often returns a
  link before either sheet is cached, and orphan links resolve once the other sheet is
  cached. Links are oriented from the sheet's `type` at cache write and upserted with
  `ignoreDuplicates`, so import order does not matter. Same RLS as `games`.
- **Collection (`collection_items`).** Personal shelf owned by `user_id`; RLS restricts all
  operations to `auth.uid()`. A row is either a BGG game (`bgg_id`) or a manual game
  (`custom_name`), enforced by a check; `(user_id, bgg_id)` is unique. Manual games use
  `custom_image_url` and render unoptimised because `next.config.ts` only allows BGG image
  hosts. `legacy_duration` is the renamed former Fast/Mid/Big column, retained temporarily
  and no longer read.
- **Game configuration (`game_options`).** Optional settings for one collection item (board
  choice or expansion toggle). `kind` is `boolean` or `choice`; checks require >= 2 choices
  for `choice` and none for `boolean`; `position` orders them. RLS follows ownership of the
  parent item. Match options merge user options with owned expansions
  (`source: "expansion"`).
- **Tournaments and players.** `tournaments` belong to an owner and target a match count.
  `tournament_players` stores guest names with nullable `user_id`; the signed-in owner is
  always player 1 (`is_owner = true`, linked to their profile). Unique
  `(id, tournament_id)` lets matches reference a winner within the same tournament.
- **Matches.** Playable history, not a live reference: `game_name` and `game_bgg_id` are
  snapshots so the log survives collection deletion (`collection_item_id` becomes `NULL`).
  `settings` is a JSON object of label -> value. `winner_player_id = NULL` means a draw
  when `is_finished = true` and "in progress" when `is_finished = false`; a composite FK
  prevents a winner from another tournament. Deleting a tournament cascades to players and
  matches only, never to the collection.
- **Anonymous trends.** `trending_app_games(days, lim)` is `SECURITY DEFINER` and returns
  catalog game data plus counters (`matches_count`, `collectors_count`). No player names or
  `user_id` ever leave it; RLS keeps the underlying tables private.

## Reads, mutations and authorisation

- Server Components read through the request-scoped Supabase client
  (`src/lib/supabase/server.ts`), so RLS applies to every query. Browser components use the
  `@supabase/ssr` browser client only when needed.
- Server Actions validate inputs with zod, confirm the signed-in user, and rely on RLS.
  Sensitive writes add explicit ownership predicates (e.g. `deleteTournament` filters on
  `owner_id`) so a policy regression cannot touch another user's data.
- `create_tournament` is an atomic `SECURITY INVOKER` SQL function (tournament + 2-8
  players in one transaction); signed-in users are its only grantees.
- Shared catalog writes use `createAdminClient()` (`src/lib/supabase/admin.ts`, service
  role) from server-only modules. If the key is absent, cache writes are skipped and BGG
  add/refresh return an explanatory degraded-mode error.
- Stats live in `src/lib/tournaments/stats.ts`: standings/wins/draws/win rate, streaks,
  game x player breakdown, most-played game, favourite games and winners. Only finished
  matches count; `src/lib/tournaments/tournaments.test.ts` pins the numbers.

## Filters, expansions and draw rules

- `src/lib/collection/filters.ts` is the single predicate (`matchesFilters`) shared by the
  collection grid, match picker and random draw (`drawablePool`). Ranges combine with AND;
  `includeMissingMetadata` (URL `includeMissing=0` disables it) keeps games lacking BGG
  metadata visible by default.
- Collection URL state: `weight`, `age`, `time` (ranges `min-max`), `includeMissing=0` and
  `sort` (`recent`, `name`, `rating`). Sorting uses `localeCompare(..., "en")`.
- Expansions remain in the collection but are grouped separately from the main grid and are
  never drawn alone. When a base game is selected for a match, owned linked expansions are
  offered as boolean options, defaulted to `"No"` by `drawSettings`; ordinary booleans are
  50/50, choices equiprobable. Historic stored `"Oui"/"Non"` values are translated only at
  display time in `match-card.tsx`.

## Auth and routing

- `src/proxy.ts` is the Next.js 16 proxy (formerly middleware) and delegates to
  `updateSession` in `src/lib/supabase/middleware.ts`: it normalises Supabase auth
  error redirects (`?error_code=otp_expired` landing on `/`) to the login screen,
  refreshes the session and redirects unauthenticated users to `/login?next=...`;
  signed-in users leave `/login`. Public routes are `/`, `/login`, `/about` and
  `/auth/*`.
- `/auth/callback` exchanges the magic-link/OAuth code for a session, sanitises `next`, and
  redirects to `/login?error=<slug>&detail=...` on failures (`invalid-link`, `google`,
  `incomplete-callback`, `configuration`). `getOrigin` prefers `NEXT_PUBLIC_SITE_URL` in
  production so Vercel preview origins do not break Supabase's redirect allow-list.
- Without Supabase env vars public pages still render; private routes redirect to `/login`
  with `error=configuration`.

## UI and generated types

- Tokens live in `src/app/globals.css`: felt, index-card paper, ink, brass, eight player
  colours plus signature utilities (`paper-sheet`, `btn-brass`, `pill`, ...). There is no
  dark mode. `src/components/design/` holds brand, paper card, paperclip and "Powered by
  BGG".
- `src/lib/supabase/database.types.ts` is checked in and maintained by hand in this
  workflow; update it whenever a migration changes tables, columns, enums or functions.
  `20260204000000_english_defaults.sql` only changes a default and function bodies, so the
  type shape is unchanged.
