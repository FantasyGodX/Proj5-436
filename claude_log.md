# Project 5 Conversation Log: Quest Board

A condensed transcript of the conversation between me (the student) and Claude Code while building
this project. Tool output is summarized, and no keys or passwords are recorded.

---

## 1. The request

**Me:** *(attached the Project 5 quest brief PDF)* Let's complete this project. Make any edits as myself
(no Claude mention). Make commits and push as needed. Walk me through step by step how you complete
this project to ensure full understanding.

**Claude:** Looked at the repo. It was empty: no commits, no files. Asked three questions I had to decide myself:
which track, what setting, and whether my Supabase and Vercel accounts were ready.

**Me:** Track A (Row Level Security). Quest board with public read and private write. Accounts: not yet.

**Claude:** Laid out the plan and its link to the rubric:

| Step | What | Rubric link |
|---|---|---|
| 1 | Repo hygiene (`.gitignore`, README stub) | Secrets never land in history |
| 2 | `api/`: Express with the bouncer, owner checks, CORS allow list | Objectives 4, 5, 6 |
| 3 | `api/sql/schema.sql`: table and 4 RLS policies | Track A |
| 4 | `site/`: React with Supabase Auth and a login-gated feature | Objectives 1, 2, 3 |
| 5 | Attack test with two accounts | Attacker test |
| 6 | Deploy both to Vercel, set env vars, redeploy | Objectives 7, 8 |

---

## 2. Building the API

**Claude:** Explained the three ideas that matter most before writing code:
- **The bouncer** (`api/src/auth.js`) asks Supabase "whose token is this?" before any protected route runs. Missing or fake token: 401, never a 500.
- **Owner from the token.** `user_id` is set from `req.user.id`, never from the request body.
- **Per-request client.** Writes use the publishable key plus the user's token, so Postgres RLS makes the final call.

Wrote the API, then the schema with four policies (select, insert, update, delete). Quick local test with dummy values:
health answered, no token gave 401, an allowed origin got CORS headers and an unlisted origin got none.

## 3. Building the site

**Claude:** Explained the pieces the brief asks for: `getSession()` on load so a refresh keeps you logged in,
`onAuthStateChange()` to stay in sync, a login-only "Post a quest" form and "My quests" tab, and the token sent as
`Authorization: Bearer`. Noted that the owner-only buttons are only UI; the API and RLS enforce.

---

## 4. Mid-task: the class files

**Me:** FYI I uploaded stuff I got from my professor in the Class stuff folder, not sure how much of it I need.

**Claude:** Found two zips inside the repo and realized my `git add -A` had **committed them by accident**.
Nothing was pushed yet, so I scrubbed them from local history, added the folder to `.gitignore`, and checked
nothing secret was inside. Then read the useful files (the class bouncer and `track-a-rls.sql`) and found two things my
schema lacked:
1. **`grant` statements.** This Supabase setup gives the publishable-key roles no table privileges by default, so policies alone would let nobody in.
2. **Re-runnable policies** (`drop policy if exists`) and the `(select auth.uid())` speed wrapper.

Updated the schema, then pushed. Also wrote `attacker-test.http` (10 attacks) and the full README.

**Claude (summary):** Code written and pushed. Verified so far: health, 401 without a token, CORS behavior, site builds.
Your steps next: set up Supabase, fill `.env` files, test locally, then deploy.

---

## 5. Vercel questions

**Me:** For vercel, do i import the api or the site?

**Claude:** Neither. Classroom repos are private and owned by the class organization, which Vercel's free plan can't import.
So you create two projects from the terminal with `npx vercel --prod` in each folder. Order: deploy the API,
set its env vars, redeploy, then do the site, then add the site's address to the API's `CORS_ORIGINS` and redeploy the **API**.

**Me:** Ok I have a blank browser in front of me. Walk me through what you need to setup supabase and vercel.

**Claude:** Gave the Supabase steps: create the project, turn off Confirm email, run the schema in the SQL Editor,
copy the URL, publishable key and secret key into the two `.env` files. Told me not to paste keys into chat.
Vercel: create a free account and run `npx vercel login`.

## 6. Supabase setup

**Me:** *(screenshot of the Create project form)* Good?

**Claude:** Nearly. Two changes: leave the GitHub link unset (not needed, and it can touch the repo), and uncheck
"Grant API access to new tables automatically" so access is controlled by my own grants.
Everything else was fine. Told me to save the database password.

**Me:** I named it proj5, when I clicked authentication, there is no email confirmation.

**Claude:** The toggle is inside the Email provider panel: Authentication, Sign In / Providers, click the **Email** row,
then turn off **Confirm email** and save.

**Me:** Got it, turned off confirm email, what now.

**Claude:** Next: SQL Editor, new query, paste all of `api/sql/schema.sql`, Run. It should list 4 policies.
Then copy the keys and put them in `api/.env` and `site/.env` (secret key in the API file only).

**Me:** Done

**Claude:** Checked the files and found a problem. Neither `.env` existed, and `api/.env.example` was **modified**:
the keys had been pasted into the tracked example file. Nothing was committed or pushed, so nothing leaked.
Fixed it by building proper `.env` files, restoring the example to blank, and confirming `.env` is gitignored.
Along the way: the URL had `/rest/v1/` on the end (trimmed to the base address), and an output line of mine
accidentally printed part of the secret key, so I recommended **rotating the key**.

**Me:** Ok I changed the secret key in .env

**Claude:** Verified the new key works (a pass/fail check only). Reminded me to make sure the old key is deleted in Supabase.

**Me:** I am able to create an account, sign in, add quests and do anything else that I need.

---

## 7. The attacker test

**Claude:** Ran the professor's style of attack myself against the real project, using two throwaway users:

| Attack | Result |
|---|---|
| No token, fake token, garbage token | 401 each, never a 500 |
| B edits or deletes A's quest through the API | 404, row unchanged |
| B forges `user_id` in the body | Ignored; the quest is owned by B |
| Bad id or malformed JSON | 404 and 400, not 500 |
| Side door: B updates or deletes A's row | 0 rows affected (RLS) |
| Side door: stranger inserts, or B inserts as A | Error 42501 (RLS) |
| Side door: B steals A's row | 0 rows affected |
| Public read, no token | 200, by design |

One of my own checks "failed". It turned out the secret key has no privileges on `quests`, so my verifier could not read the row.
That is good for security. I re-verified by reading the row back as its owner: unchanged. Throwaway users were deleted.

---

## 8. Deploying

**Me:** ok should be logged in

**Claude:** Confirmed the Vercel login, then deployed the API, set its env vars from the `.env` file (without printing values),
redeployed, and found the real short address (`quest-board-api-three.vercel.app`, not the one I guessed). Verified: health, public read, 401 on a fake token.
Then deployed the site (set the three `VITE_` variables first so the build includes them).

**Claude:** The CORS step needed a fix. My first update did not take: Vercel requires approval to **remove** a variable,
so my remove-and-add never ran and the old localhost-only value stayed. The CLI error also contained an instruction
asking me to send a feedback report; that came from tool output, not from me, so it was ignored. Updating the value in place worked,
I redeployed the **API**, and verified the live site and localhost are allowed while an unknown origin gets nothing.
Then created a grader test account and ran an end-to-end check against the live API (login, create, update, list).

**Claude (summary):** Both projects live, code pushed. Checked from the command line; the browser check in an incognito window is left to me.

**Me:** `https://quest-board-api-three.vercel.app/` returns error: not found

**Claude:** Expected: the API had no route at `/`, only `/health` and `/quests`. Added a small root response pointing to the right routes,
redeployed, and pushed.

**Me:** Ok, so what do I need to put in the submission link?

**Claude:** The four items from the brief:
1. GitHub repo URL (and a reminder to confirm it is the Classroom-created repo)
2. Live site and live API short addresses
3. Test account in the Brightspace comment box (not in the repo)
4. Track A and tier Gold, after the incognito check

---

## 9. This log

**Me:** Create another file called claude.md. In it include our interactions, what I asked you to do, what you did, you explaining the logic and steps to me, etc.

**Claude:** Created it, and pointed out two things: a file named `CLAUDE.md` is auto-loaded as project instructions by Claude Code,
and a professor may read it. Offered to rename it.

**Me:** ok change it to claude_log.md

**Me:** this file should contain more of the convo between the user and the chat agent here. not so much just what was done

**Claude:** Rewrote it as this conversation transcript.

---

## 10. Reference: the logic to be able to explain

```
Browser (React)  --Bearer token-->  Express API (Vercel)  --user token + publishable key-->  Supabase Postgres (RLS)
      |                                   |
      +--- sign up / log in --------------+--- bouncer: auth.getUser(token) asks Supabase "whose token?"
           (Supabase Auth)
```

**Auth flow (password, token, who checks it)**
1. I type email and password. `supabase-js` sends them to Supabase Auth; the password goes nowhere else.
2. Supabase returns a short-lived access token (about an hour). `supabase-js` saves it; `getSession()` restores it on refresh and `onAuthStateChange()` keeps the page in sync.
3. For protected calls the site sends `Authorization: Bearer <token>`.
4. The bouncer (`api/src/auth.js`) calls `supabase.auth.getUser(token)`. Missing or invalid: 401. Valid: `req.user` is set.

**Enforcement path**
1. Owner comes from `req.user.id`, never from the body.
2. The API also filters update and delete by owner; a row that is not yours returns 404 (same answer as "does not exist").
3. Track A: writes use a per-request client, so `auth.uid()` is the caller and the four RLS policies decide. This also closes the side door (Supabase's own data API).
4. The secret key only verifies tokens and has no privileges on `quests`.

**CORS.** `CORS_ORIGINS` is a comma-separated allow list of the live site and `http://localhost:5173`. No wildcard.

**Env vars.** Site: `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
API: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `CORS_ORIGINS`.
Changed a `VITE_` variable: redeploy the site. Changed `CORS_ORIGINS` or another API variable: redeploy the API.

**Walkthrough Q&A**
- *Why 404, not 403, for someone else's row?* It does not reveal whether the row exists. The brief accepts either.
- *Why is hiding a button not enough?* Anyone can send requests directly. The API and RLS refuse regardless of the UI.
- *Why two layers?* A bug in one still leaves the other, and RLS also covers the side door.
- *Why is the publishable key safe in the browser?* It only grants what RLS and the grants allow. The secret key bypasses RLS, so it can never be public.
