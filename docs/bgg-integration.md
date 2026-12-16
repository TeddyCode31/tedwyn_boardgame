# BoardGameGeek integration

Everything BGG-related is isolated in `src/lib/bgg/`. Read this before changing that
module, the `/api/bgg/*` handlers, or anything that calls them.

## Source and token policy

- API: BGG XML API2 at `https://boardgamegeek.com/xmlapi2` (no `www`).
- Since late 2025 the API requires an application token sent as
  `Authorization: Bearer <BGG_API_TOKEN>`. Register at
  <https://boardgamegeek.com/applications> (non-commercial use); approval can take a week+.
- The token is server-only and never reaches the browser. Every call happens in a Next.js
  Route Handler or Server Action/Component: `/api/bgg/search`, `/api/bgg/hot`,
  `/api/bgg/game/[id]` and collection actions. Never prefix it with `NEXT_PUBLIC_`.
- All three proxies call `requireUser()` (401 `unauthorized` without a session) and return
  `503 not_configured` when the token is missing. Errors are normalised by
  `bggErrorResponse` / `bggNotConfiguredResponse` in `src/lib/bgg/http.ts`.

## Module seam and endpoints

- `src/lib/bgg/types.ts` defines zod schemas (`bggSearchResultSchema`, `bggGameSchema`,
  `bggHotItemSchema`) and the `BggClient` interface (`isConfigured`, `searchGames`,
  `getGame`, `getHot`). `src/lib/bgg/index.ts` exports the default `bggClient` plus
  `searchGames`, `getGame`, `getHot`. Mock `bggClient` in tests instead of hitting BGG.
- Endpoints used:
  - Search: `/search?query=<q>&type=boardgame` (min 2 characters, up to 15 results).
  - Sheet: `/thing?id=<id>&stats=1` (name, year, description, images, rating, players,
    playing time, `weight`, `minage`, playtime range, expansion links).
  - Hot list: `/hot?type=boardgame` (cached one hour).

## Request behaviour

- `fetchBggXml` in `src/lib/bgg/client.ts` serialises calls through a per-instance promise
  queue: BGG asks for sequential requests and no bursts.
- Each request has a 15 s timeout, at most 4 attempts, and retries on `202` (BGG preparing
  the response), `429`, `5xx` and network failures with exponential backoff (1 s, 2 s, 4 s,
  capped at 8 s), honouring `Retry-After` when present. Non-retryable HTTP errors surface
  as `BggError` with their status; unexpected XML becomes `BggParseError`.
- Parsing (`fast-xml-parser` + zod) in `src/lib/bgg/parse.ts` tolerates unstable XML:
  single/repeated nodes, primary name selection, HTML entity decoding and tag stripping
  for descriptions, HTTP(S)-only URLs, year bounds, rating clamped 0-10, `averageweight = 0`
  mapped to `null` (missing, not weight 1), and expansion links kept in both directions
  (oriented when cached).

## Caching and degraded mode

- `games` is a shared cache written only with the service-role client (`cacheGame` in
  `src/lib/bgg/cache.ts`); `getGameWithCache` reads a sheet when `cached_at` is under 30
  days old, otherwise fetches and upserts it. `cacheExpansionLinks` upserts
  `game_expansions`; a link write failure is logged but non-blocking.
- The hot list uses Next fetch caching with `revalidate: 3600` (one hour). Never call BGG
  on every render.
- `refreshGameCache` (Server Action) refreshes collection games one at a time, skips
  sheets that are fresh and carry filter metadata, and relies on RLS to ensure the caller
  owns the collection item.
- **Degraded modes.** Without `BGG_API_TOKEN`, search shows a clear message and offers
  manual entry (name, optional image URL, notes); hot trends show a not-configured notice.
  Without `SUPABASE_SERVICE_ROLE_KEY`, the catalog cache cannot be written and BGG
  add/refresh returns an explanatory error. Public pages and manual entries still work.
- `next.config.ts` restricts `next/image` remote patterns to BGG/geekdo hosts; manual games
  use an unoptimised image path.

## Terms of use and attribution

- BGG data is displayed **unmodified** (descriptions only have HTML markup stripped), for
  **non-commercial** use. Show "Powered by BGG" with a logo linked to
  <https://boardgamegeek.com> near BGG data: use
  `src/components/design/powered-by-bgg.tsx` (home trends card, About page, footer).
- Do not use BGG data to train an AI model. Do not add unauthenticated public proxies or
  endpoints with unbounded token usage; the token quota is shared and rate-limited.
- "MeepleTable" must not include "BGG" or "BoardGameGeek" in its name; BGG appears only as
  the credited data source.
