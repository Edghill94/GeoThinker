# GeoThinker

A fast, casual multiple-choice geography game. Look at a place, pick the city from 4 options, climb the leaderboard. Each game is 25 rounds, 1 point per correct answer; new games are gated by a 5-minute server-side cooldown so the leaderboard rewards consistency.

## Quick start

```bash
git clone <repo> geothinker
cd geothinker
npm install
cp .env.example .env.local   # fill DATABASE_URL and NEXTAUTH_SECRET
npm run db:migrate            # creates the SQLite DB and seeds 50 manual locations + 3 fake users
npm run dev
```

Open http://localhost:3000.

> The minimum viable env is `DATABASE_URL` + `NEXTAUTH_SECRET`. Google sign-in and real photographic seeding require additional keys (below); the app degrades gracefully without them.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn-style UI primitives
- Prisma ORM (SQLite local, Postgres in production)
- NextAuth.js v5 (Google OAuth + persistent guest cookie)
- Framer Motion for round transitions

## Enable Google sign-in

1. Create OAuth credentials at https://console.cloud.google.com/apis/credentials
2. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google` (and your prod URL)
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`
4. Restart dev server. The "Sign in with Google" button appears on the landing page.

## Real images via the location seeder

The 50 manual locations ship with **placeholder images via picsum.photos** so the game mechanics work end-to-end with no setup. To populate real geographic photos:

1. Get a free Mapillary API token: https://www.mapillary.com/dashboard/developers
2. (Optional) Get a free Unsplash access key as a fallback: https://unsplash.com/developers
3. Add to `.env.local`:
   ```
   MAPILLARY_ACCESS_TOKEN="..."
   UNSPLASH_ACCESS_KEY="..."
   ```
4. Run:
   ```bash
   npm run seed:locations
   ```
   This pulls ~15 street-level photos per city from `data/target-cities.json` (~100 cities). Mapillary is the primary source; Unsplash fills any gaps. Results are deduped by `(source, sourceId)` so the script is safe to re-run.

To add cities, edit `data/target-cities.json` and re-run the seeder.

## Reset / iterate on the database

```bash
npm run db:reset    # drop, re-create, re-run seed.ts
npm run db:studio   # open Prisma Studio
```

## Deploying to Vercel + Neon

1. Create a Postgres database at https://neon.tech (or Supabase)
2. Push the repo to GitHub and import into Vercel
3. In Vercel project settings, set env vars:
   - `DATABASE_URL` (Postgres connection string from Neon)
   - `NEXTAUTH_SECRET` (generate with `openssl rand -base64 32`)
   - `NEXTAUTH_URL` (your production URL)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (optional)
   - `MAPILLARY_ACCESS_TOKEN`, `UNSPLASH_ACCESS_KEY` (optional)
4. Switch the Prisma datasource provider to `postgresql` in `prisma/schema.prisma`, run `npx prisma migrate deploy`, then deploy.

## Architecture notes

- Anti-cheat: only the current round is sent to the client; all answers and scoring happen server-side. The `/answer` endpoint enforces a per-user 1 req/sec rate limit.
- Cooldown: the server is the source of truth (`User.lastGameAt`); the navbar timer counts down locally and re-syncs every 10 seconds.
- Pluggable image sources: implement `ImageSource` in `lib/image-sources/` and register it in `index.ts`.
- The `Round.options` column is JSON-encoded as a string for SQLite/Postgres parity.

## NPM scripts

| Command                | What it does                                       |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Next dev server                                    |
| `npm run build`        | Production build                                   |
| `npm run start`        | Run the production build                           |
| `npm run lint`         | ESLint                                             |
| `npm run db:migrate`   | Prisma migrate dev                                 |
| `npm run db:reset`     | Drop, re-create, re-seed                           |
| `npm run db:seed`      | Run `prisma/seed.ts` (manual locations + users)    |
| `npm run db:studio`    | Open Prisma Studio                                 |
| `npm run seed:locations` | Fetch real images from Mapillary / Unsplash      |
