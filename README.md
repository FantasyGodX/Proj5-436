# Quest Board

A guild quest board. Adventurers sign up, post quests, and move their own quests
from open to claimed to done. CSC 436 Project 5 (Full-Stack Integration), **Track A: Row Level Security**.

- **Live site:** https://quest-board-site-omega.vercel.app
- **Live API:** https://quest-board-api-three.vercel.app (health check: `/health`)

## Is reading public or private?

**Reading is public, writing is private.** Anyone, even logged out, can browse every quest.
Only a logged-in user can create quests, and only the owner can edit or delete a quest.
A break-in means changing or deleting someone else's quest, or creating one in their name.

## How it works

1. The site signs users up and in with Supabase Auth (`supabase-js`, publishable key). The session is
   restored with `getSession()` and kept current with `onAuthStateChange()`.
2. The site sends `Authorization: Bearer <access token>` to the API.
3. The API's bouncer (`api/src/auth.js`) calls `supabase.auth.getUser(token)`. Invalid or missing: 401.
4. The owner (`user_id`) is stamped from the verified token (`req.user.id`), never from the request body.
5. Writes run through a per-request Supabase client (publishable key + the user's token), so Postgres
   Row Level Security decides. The API also filters by owner; a row that isn't yours gives 404.
6. RLS has one policy per action (select, insert, update, delete) in `api/sql/schema.sql`, so the
   Supabase data API ("side door") gives a stranger nothing they shouldn't have.

## Run locally

Setup once: create a Supabase project, turn **Confirm email off** (Authentication > Sign In / Providers > Email),
and run `api/sql/schema.sql` in the SQL Editor.

```bash
# API
cd api
cp .env.example .env     # fill in the values
npm install
npm run dev              # http://localhost:3001

# Site (second terminal)
cd site
cp .env.example .env     # fill in the values
npm install
npm run dev              # http://localhost:5173
```

## Environment variables (names only)

| Project | Variable | Notes |
|---|---|---|
| Site | `VITE_API_URL` | API address, no trailing slash |
| Site | `VITE_SUPABASE_URL` | public |
| Site | `VITE_SUPABASE_PUBLISHABLE_KEY` | public by design; baked into the JS at build |
| API | `SUPABASE_URL` | |
| API | `SUPABASE_SECRET_KEY` | **secret**: only verifies tokens; never used for quest data |
| API | `SUPABASE_PUBLISHABLE_KEY` | Track A: per-request client so RLS decides |
| API | `CORS_ORIGINS` | comma-separated allow list: live site origin + `http://localhost:5173` |

## CORS

The API allows only origins listed in `CORS_ORIGINS`. There is no wildcard. Requests without an
`Origin` header (curl, server-to-server) are not browser requests; the bouncer protects those routes.

## Deploy (two Vercel projects)

```bash
cd api  && npx vercel --prod   # then set SUPABASE_*, CORS_ORIGINS in the dashboard, redeploy
cd site && npx vercel --prod   # then set VITE_* in the dashboard, redeploy
```

Pushing to GitHub does not update the live app; only a deploy does.

## Attacker test

`attacker-test.http` runs: no token, fake token, another user's row through the API, forged owner,
and the Supabase side door. Every attack should fail.
