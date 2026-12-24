# MeepleTable

> Human setup guide. AI agents: work from [`CLAUDE.md`](CLAUDE.md) (rules + where to look)
> and open this file only for setup, env vars, Supabase/Vercel consoles or auth debugging.

**MeepleTable** brings a household's board game collection, tournaments between friends and
match statistics together in a notebook of index cards resting on felt.

- Collection enriched with BoardGameGeek data (or entered by hand).
- Tournaments for 2 to 8 players; guests need no account.
- Matches with a random draw of game and settings, winner in one click.
- Per-tournament stats: wins, streaks, favourite games.
- Anonymous app trends and BoardGameGeek trending games.

English interface, mobile-first, designed to be used at the table.

## 1. What you need

| Tool | Version | Purpose |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 20+ | Run the app |
| npm | bundled with Node | Install dependencies |
| [Git](https://git-scm.com) | recent | Get the code |
| [Supabase CLI](https://supabase.com/docs/guides/cli) | recent | Local database and migrations |
| [Supabase](https://supabase.com) account | free | Host database and authentication |
| [Vercel](https://vercel.com) account | free | Publish the site |

Not comfortable with a terminal? Follow the steps in order and copy commands one by one; each
command is explained.

## 2. Local setup

```bash
git clone <repository-url> meepletable
cd meepletable
npm install
cp .env.example .env.local        # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. The app starts even without a database: sign-in and personal
data stay unavailable until Supabase is configured. Keep `.env.local` open for step 3.

## 3. Create the Supabase project

1. Sign in at <https://supabase.com/dashboard>, click **New project**, pick a name (e.g.
   `meepletable`), a database password (write it down) and the nearest region; wait ~2 min.
2. In **Project Settings -> API**, copy into `.env.local`:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** -> `SUPABASE_SERVICE_ROLE_KEY`

Warning: the `service_role` key bypasses database security rules. Never publish it or use it
in browser-executed code.

3. Apply the migrations in `supabase/migrations/` (versioned, authoritative, idempotent where
   possible). With the Supabase CLI (recommended):

   ```bash
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push
   ```

   The reference is in **Project Settings -> General -> Reference ID**. Without the CLI: open
   **SQL Editor**, then copy/run each file in `supabase/migrations/` in alphabetical order.
   Apply SQL **before** deploying code that depends on it; `database.types.ts` is kept in sync
   in the same commit.

4. Enable email sign-in in **Authentication -> Providers -> Email**: enable **Email** and keep
   **magic link** on (the main method). In **Authentication -> URL Configuration**, set Site
   URL to `http://localhost:3000` locally and to the exact production origin (the domain
   that actually serves the app in Vercel, e.g. `https://<project>.vercel.app`) once
   deployed, and list the Redirect URLs:
   `http://localhost:3000/auth/callback` **and** `https://<production-origin>/auth/callback`.

### Magic link troubleshooting ("Email link is invalid or has expired")

An `otp_expired` error on sign-in comes from two independent things; check both.

1. **Supabase configuration (silent failure / no session after clicking).** The production
   origin in Vercel's `NEXT_PUBLIC_SITE_URL` must be **exactly** the same origin as Supabase's
   **Site URL**, and `<origin>/auth/callback` must be in **Redirect URLs**. If it is not,
   Supabase ignores `redirectTo`, falls back to the Site URL and puts the error on the home
   page (`/?error=...&error_code=otp_expired`). The app now forwards those errors to
   `/login?error=invalid-link`, but only the dashboard settings fix the sign-in itself.
   Supabase Auth logs (**Logs -> Auth**) show the rejected redirect URL.
2. **The link itself is one-time and time-limited.**
   - Default lifetime is 1 hour; raise it in **Authentication -> Providers -> Email ->
     Email OTP Expiration** (for example `86400` seconds) if emails are often read later.
   - Requesting a new link invalidates the previous one: always open the **most recent**
     email.
   - Clicking a link twice, or an email security scanner opening it first (Outlook Safe
     Links, some antivirus/webmail filters), consumes the token before you click.
   - On Supabase's built-in SMTP, email sending is heavily rate-limited (a few messages per
     hour) and delivery can be delayed; configure custom SMTP for reliable delivery.
   - By default the email template goes through Supabase's verify endpoint and requires the
     same browser that requested the link (PKCE cookie). For the most robust flow, set the
     **Magic Link** template in Supabase to point straight at the app callback (works on
     another device and avoids the verify redirect):

     ```html
     <a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=magiclink">
       Sign in to MeepleTable
     </a>
     ```

   Note: **Site URL** must be the production origin for `{{ .SiteURL }}` to point at the
   deployed app.

### Google sign-in (optional)

Google sign-in needs **three consistent settings** across two consoles. If one is missing,
"Continue with Google" fails — the most common failure, and not a code issue.

1. **Google Cloud Console** -> *APIs & Services* -> *Credentials* -> OAuth 2.0 Client ID
   (Web application): _Authorised redirect URIs_ must contain **exactly**
   `https://<project-ref>.supabase.co/auth/v1/callback`. This is **Supabase's** URL, not your
   site's; if missing, Google rejects before the consent screen (`redirect_uri_mismatch`).
2. **Supabase** -> *Authentication* -> *Providers* -> *Google*: enable the provider and paste
   the **Client ID** and **Client Secret** from step 1. A disabled provider fails at click time.
3. **Supabase** -> *Authentication* -> *URL Configuration* -> *Redirect URLs*: add
   `https://<your-domain>/auth/callback` **and** `http://localhost:3000/auth/callback`. If the
   return URL is absent, Supabase ignores it silently and redirects to the Site URL (home page,
   signed out, no error).

**Vercel previews.** Each preview has a unique hostname that cannot be allow-listed. The app
uses `NEXT_PUBLIC_SITE_URL` as the return origin in production: set it in Vercel to the
production URL. Consequence: Google sign-in works only on the production domain; magic links
work everywhere. On failure, the login screen shows the **technical detail** returned by
Google or Supabase, distinguishing the three cases above.

## 4. BoardGameGeek (optional at first)

Since late 2025 the BGG API requires a token: register an application at
<https://boardgamegeek.com/applications> (non-commercial use; approval can take days) and copy
the token to `BGG_API_TOKEN` in `.env.local`.

**Without a token the app remains usable**: search shows a clear message and offers manual
game entry (name, image URL, notes). The token stays server-only; every request goes through
Next.js Route Handlers/Server Actions. See [`docs/bgg-integration.md`](docs/bgg-integration.md)
for rate limits, caching and attribution.

## 5. Useful scripts

| Command | Effect |
| --- | --- |
| `npm run dev` | Dev server on <http://localhost:3000> |
| `npm run build` / `npm run start` | Production build / run it |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm run format` / `npm run format:check` | Prettier write / check |
| `npm test` | Unit tests (BGG parsing, stats, draw, filters) |
| `npm run test:e2e` | Playwright end-to-end test |
| `npm run db:types` | Regenerate Supabase types (linked project) |
| `npm run db:test` | pgTAP RLS tests (local Supabase) |

## 6. Tests

- **Unit:** `npm test` covers BGG XML parsing (fixtures), tournament stats, random draw of
  games/settings and collection filters.
- **RLS:** `supabase/tests/rls.test.sql` checks that one user neither sees nor changes another's
  data. With a local Supabase: `supabase start` then `supabase test db`. Without Docker it
  cannot run; the SQL is reviewed manually and RLS is enforced by Postgres in production.
- **E2E:** `e2e/tournament.spec.ts` replays create tournament -> start match -> name winner ->
  check standings. Prerequisites: reachable Supabase with migrations; `SUPABASE_SERVICE_ROLE_KEY`
  in `.env.local` (setup creates test user `e2e@meepletable.test` and a minimal collection);
  then `npx playwright install chromium` and `npm run test:e2e`. The test starts `npm run dev`
  if nothing listens on port 3000. Target another URL with
  `E2E_BASE_URL=https://... npm run test:e2e`.

## 7. Starter data (optional)

`supabase/seed.sql` adds the v1 collection (Everdell, Harmonies, Parks, etc.) and its known
settings to the **first user** in `auth.users`. Create your account, then run the file in the
SQL Editor or run `supabase db reset` locally. It is idempotent (no duplicates on rerun).

## 8. Deploying to Vercel

1. Push the code to GitHub (private or public).
2. On <https://vercel.com/new>, import the repository; Vercel detects Next.js — keep defaults.
3. In **Environment Variables**, add the same variables as `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `BGG_API_TOKEN`, and `NEXT_PUBLIC_SITE_URL` (the exact
   Vercel production origin, e.g. `https://<project>-<hash>.vercel.app` — copy it from the
   Vercel dashboard's Domains section, do not guess it). Changing an environment variable
   requires a new deployment.
4. Click on **Deploy**.
5. In Supabase -> **Authentication -> URL Configuration**, set **Site URL** to the same
   origin and add it to **Redirect URLs** as `https://<origin>/auth/callback` (the path is
   required, not just the origin).
6. **Turn off Vercel Deployment Protection for Production** (Vercel project -> Settings ->
   Deployment Protection). When Vercel Authentication / Standard Protection is enabled,
   every visitor is redirected to a Vercel login page and `/auth/callback` is blocked, so
   magic links and Google sign-in never work for anyone else. Keep protection only on
   preview deployments if you want.

Every `git push` then redeploys automatically.

## 9. Project structure

```
src/
  app/                 App Router pages, Server Actions, Route Handlers
    collection/        grid, game sheet, CRUD actions
    tournaments/       list, creation, tournament, stats dashboard
    api/bgg/           server proxies for BoardGameGeek (search, game, hot)
  components/          collection/, design/, layout/, tournaments/, trends/, ui/
  lib/
    bgg/               isolated BGG client (search, game, hot, cache)
    collection/        collection queries, filters and types
    tournaments/       queries, stats, random draw
    trends/            anonymous aggregates and hot list
    supabase/          browser / server / admin clients, types
e2e/                   Playwright tournament journey test
supabase/              config.toml, migrations/, tests/rls.test.sql, seed.sql
docs/                  architecture.md, bgg-integration.md, original-brief.md
```

**Art direction:** colours, typography and shadows are tokens in `src/app/globals.css`:
felt `#223227`, paper `#F2E9D3`, brass `#C08A2E`, ink `#2B2013`, eight player colours. Do not
hard-code them in components. There is no dark mode.

Further reading: [`CLAUDE.md`](CLAUDE.md) (agent working rules and where to look),
[`docs/architecture.md`](docs/architecture.md) (data-model rationale),
[`docs/bgg-integration.md`](docs/bgg-integration.md), [`docs/backlog.md`](docs/backlog.md)
(known bugs), and [`docs/original-brief.md`](docs/original-brief.md) (archived brief).

## 10. Credits

Game data comes from **BoardGameGeek**, displayed without modification, for **non-commercial**
use. The "Powered by BoardGameGeek" badge is shown near the relevant data. MeepleTable is
neither affiliated with nor sponsored by BoardGameGeek.

MeepleTable — private project, non-commercial use.
