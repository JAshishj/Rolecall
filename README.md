# RoleCall

**A club staffing board that keeps the empty seat in plain sight.**

RoleCall was built for the ISTE recruitment task: a one-day MVP that answers one question at a glance — *which workshop role still needs a person?*

- **Live demo:** **not deployed yet.** Add the Vercel URL here after the deploy steps below.
- **Demo room code:** `DEMO-1234`
- **Direct board link:** `https://YOUR-FRONTEND.vercel.app/rooms/DEMO-1234`

![RoleCall board with Asha on the Explainer seat and five seats still open](docs/board-claimed.png)

## The demo in 30 seconds

1. Open the direct board link. The seeded room is **ISTE Winter Workshops** with one Figma workshop and three roles: Explainer (1 seat), PPT Creator (2), Volunteer (3).
2. Add the name **Asha**, join, and claim the Explainer seat.
3. Open the same board in a second browser (or an incognito window) and press **Refresh**. Explainer now reads **Full** and shows **Asha**.
4. Release the seat from the first browser. Refresh the second board: the seat is open again, and a different person can claim it.

The board also refreshes itself every five seconds. The **Refresh** button stays available for the demo.

## Why this is more than a list of names

The important thing on the screen is the job that **still needs a person**, not the people who already volunteered.

- Open roles get a vermilion **“N seats open”** badge and a coloured left rule.
- Empty roles say **“No one yet — this is the gap.”**
- The header and each workshop show the remaining open-seat count.
- Full roles recede into a quieter grey card.

That single design choice is the idea I can demonstrate and defend: an organiser opening the board should spot “needs one explainer” immediately.

## Stack

| Part | Choice | Where |
|---|---|---|
| Browser | React 19, Vite, React Router, plain CSS | `client/` |
| Server | Node.js, Express 4, `cors` | `server/index.js` |
| Storage | PostgreSQL via `pg` | `server/db.js`, `server/schema.sql` |
| Identity | Random token from Node `crypto`, SHA-256 hash stored in the database | `server/index.js` |
| Updates | Fetch on load, on every claim/release, every 5 seconds, and via the Refresh button | `client/src/Board.jsx` |

No ORM, global state library, Socket.IO, or extra architecture layers. The build intentionally stays small enough to explain line by line.

## How one click moves through the app

1. **`client/src/RoleCard.jsx`** — the Claim button calls the handler passed from `Board.jsx`.
2. **`client/src/Board.jsx`** — `handleClaim` sends the request and then re-fetches the board.
3. **`client/src/api.js`** — `POST /api/roles/:id/claim` with the member token in `x-member-token`.
4. **`server/index.js`** — validates the token, finds the member, and checks the role.
5. **`server/claims.js`** — opens a transaction, locks the role row with `SELECT ... FOR UPDATE`, counts existing claims, inserts only if a seat is free, then commits or rolls back.
6. **`GET /api/rooms/:code`** — rebuilds the board from `claims` joined to `members`, so the next fetch shows the new name.

### The last-seat race

Two people can tap the last seat together. The role row is locked before the count, so the second transaction waits and then sees the updated count. For release, the `DELETE` only matches the authenticated member’s own row. The smoke test checks this by firing both claims at once.

## File map

```text
rolecall/
  README.md
  .gitignore
  client/
    package.json
    .env.example
    index.html
    vite.config.js
    vercel.json              # SPA fallback for /rooms/:code
    public/favicon.svg
    src/
      main.jsx
      App.jsx                # home and board routes
      Board.jsx              # join form, workshops, refresh, feedback
      RoleCard.jsx           # capacity, claimants, claim/release button
      api.js                 # fetch wrapper
      index.css
  server/
    package.json
    .env.example
    index.js                 # Express setup and routes
    db.js                    # pg pool
    claims.js                # claim transaction and release query
    schema.sql
    seed.sql
    smoke-test.mjs           # API checks, including the last-seat race
  docs/
    home.png
    board-open.png
    board-claimed.png
    board-mobile.png
```

## Run it locally

**Prerequisites:** Node.js 20+ and PostgreSQL 14+ (local or a free Neon database).

1. Create a database and load the schema and demo seed:

   ```bash
   createdb rolecall
   psql -d rolecall -f server/schema.sql
   psql -d rolecall -f server/seed.sql
   ```

   With a hosted URL, pass the connection string instead:

   ```bash
   psql "$DATABASE_URL" -f server/schema.sql
   psql "$DATABASE_URL" -f server/seed.sql
   ```

   The seed only inserts `DEMO-1234` when it is absent, so re-running it keeps the demo and its claims.

2. Start the API:

   ```bash
   cd server
   npm install
   cp .env.example .env      # Windows: copy .env.example .env
   # set DATABASE_URL in .env
   npm run dev
   ```

   Expected output: `RoleCall API listening on http://localhost:4000`.

3. Start the client in another terminal:

   ```bash
   cd client
   npm install
   cp .env.example .env      # VITE_API_URL=http://localhost:4000
   npm run dev
   ```

4. Open <http://localhost:5173>, click **Open the demo board**, or go straight to <http://localhost:5173/rooms/DEMO-1234>.

### Environment variables

| File | Variable | Purpose |
|---|---|---|
| `server/.env` | `DATABASE_URL` | PostgreSQL connection string |
| `server/.env` | `PORT` | API port, default `4000` |
| `server/.env` | `CLIENT_ORIGIN` | Allowed browser origin, e.g. `http://localhost:5173` |
| `server/.env` | `PGSSL` | Optional `true` when a host needs SSL but the URL does not say so |
| `client/.env` | `VITE_API_URL` | API origin, e.g. `http://localhost:4000` |

Real `.env` files are ignored by git; only `.env.example` files are committed.

## API

| Route | Input | Response |
|---|---|---|
| `GET /health` | — | `200 {ok:true}` |
| `GET /api/rooms/:code` | Room code | `200` room name and workshops, each with roles and public claimants |
| `POST /api/rooms/:code/join` | `{name}` | `201 {memberId,token}`; name trimmed, 1–40 characters |
| `POST /api/roles/:id/claim` | `x-member-token` | `201 {ok:true}`; `409` when already claimed or full |
| `DELETE /api/roles/:id/claim` | `x-member-token` | `204` after releasing the caller’s own claim |

Short JSON errors are returned for bad input (`400`), an invalid token (`401`), and missing rooms or inaccessible roles (`404`). The public board never returns tokens or token hashes.

## Data model

| Table | Columns |
|---|---|
| `rooms` | `id`, `code` unique, `name` |
| `workshops` | `id`, `room_id`, `title` |
| `roles` | `id`, `workshop_id`, `name`, `capacity` (positive) |
| `members` | `id`, `room_id`, `name`, `token_hash` unique |
| `claims` | `role_id`, `member_id`, composite primary key |

Each claims row is one occupied seat. Open seats are derived as `capacity - count(claims)`, never stored, so the number cannot drift out of sync.

## What was actually checked

- **API smoke test:** `cd server && npm run smoke` against local PostgreSQL 18 — **25/25 passed**. It covers health, the seeded board, joining, invalid names, unknown rooms, missing/invalid tokens, claiming, duplicate claims, a full role, foreign release, own release, the simultaneous last-seat race (one `201`, one `409`, exactly one row), and cleanup.
- **Two-browser walkthrough:** Chrome driven through two isolated browser contexts — **15/15 checks passed**, including Asha claiming in one context, the second context seeing her after refresh, release, Ben claiming the seat, and the first context seeing Ben. No browser console errors.
- **Mobile layout:** 390 × 844 viewport, no horizontal overflow. Screenshot in `docs/board-mobile.png`.
- **Production build:** `cd client && npm run build` completed; Vite output was 272 kB JS (86 kB gzipped).
- **Seed idempotency:** ran `schema.sql` and `seed.sql` a second time; still one room, one workshop, three roles, no duplicate claims.

**Not checked:** a hosted deployment (no hosting credentials were available while building), Safari/Firefox, load testing, or multi-room behaviour. The browser walkthrough was a one-off script run during the build; the repeatable test committed to the repo is the API smoke test.

## Rough edges and future work

- **Only the seeded room exists.** Creating rooms, editing workshops, and admin tools are the obvious next feature, not present today.
- **Identity is browser-local.** The member token lives in `localStorage`. Clearing storage or switching browsers loses the ability to release your own seat, and there is no account recovery. Another member cannot release it for you.
- **No admin override.** If someone claims a seat and disappears, only an admin with database access can remove the claim.
- **Names are not unique.** Two people can both join as “Asha”; the board shows both claims.
- **Polling, not push.** Updates arrive every five seconds or on Refresh. Fine for one workshop board, not for a large live event.
- **No rate limiting or abuse controls.** The token is the only write credential, and anyone with the room code can read the public names. A production version would need rate limits and probably moderation.
- **One workshop per seeded room.** The schema supports many, but the seed demonstrates one.

Future work, deliberately left out of the one-day build: organiser-created rooms, invitations and approvals, moving people between roles, roster export, QR codes, skill matching, and real-time updates.

## Deploy (free plans)

The app is ready for the existing Vercel + Render + Neon setup. Order matters because each side needs the other’s final URL.

1. **Neon:** create a project and copy the connection string. In the Neon SQL editor, run the contents of `server/schema.sql`, then `server/seed.sql`.
2. **Render:** create a Web Service from this repository with **root directory `server`**, build command `npm install`, start command `npm start`, and health check path `/health`.
   - Set `DATABASE_URL` to the Neon string.
   - Set `CLIENT_ORIGIN` to the Vercel URL once it exists. Until then, use a placeholder and update it after step 3.
   - A Neon URL is detected automatically for SSL. If another host needs SSL, set `PGSSL=true`.
3. **Vercel:** import the repository with **root directory `client`**, framework Vite, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to the Render URL (no trailing slash). `client/vercel.json` supplies the SPA rewrite so a direct `/rooms/DEMO-1234` link works.
4. Set Render’s `CLIENT_ORIGIN` to the final Vercel origin and redeploy the API. CORS must match exactly.
5. Open the hosted `/rooms/DEMO-1234` link, run the two-browser walkthrough, and replace the live link at the top of this README.

Free Render services sleep. Open `/health` or the board a minute before the demo so the first request is not a cold start.

## One surprise worth remembering

I expected “count the rows, insert if there is room” to be enough. Then I thought about two people tapping the single Explainer seat at the same time: both requests could count zero and both insert. The fix was to take one connection, begin a transaction, lock the role row with `SELECT ... FOR UPDATE`, count, insert, and commit. The smoke test now fires both claims together and asserts one `201` and one `409`, so the protection is demonstrated rather than assumed.

## 90-second walkthrough

| Time | Show | Say |
|---|---|---|
| 0–15 s | Open the seeded Figma workshop. | “Imagine we have volunteers for a workshop, but nobody has agreed to explain the exercises. RoleCall makes that gap the loudest thing on the board.” |
| 15–40 s | Point at Explainer · 1 seat open. Join as Asha, claim it, then refresh the second browser. | “Every role has a fixed number of seats. When Asha takes this one, both people see who is responsible.” |
| 40–60 s | Point at Asha’s name and the new open-seat count. | “Claim sends a request from React to Express. The server checks the role’s capacity, locks that row while it checks, and saves a claim row in PostgreSQL. Refresh reads those rows back.” |
| 60–75 s | Release the seat. | “Open seats are calculated from saved claims, not stored separately. Deleting Asha’s claim makes the seat available again, and the count cannot drift.” |
| 75–90 s | Leave the board visible. | “The demo starts with a prepared room because we had one day. The next thing I would add is a form for organisers to create their own workshops.” |

### Follow-up answers to practise

- **Why use this alongside WhatsApp?** Chat is for discussing the event. This board answers one specific question in one glance: which role still needs a person, and how many?
- **Why store claims separately?** A claim links one member to one role. Asha can take two roles, and a role can have several members, so each link is its own row.
- **What if two people take the last seat together?** The server locks the role row during the check and insert. The second request waits, then sees the updated count. I tested it with simultaneous requests in `server/smoke-test.mjs`, not just one-after-another clicking.
- **How was AI used?** This MVP was built from a one-day plan with an AI coding assistant. The assistant generated most of the React, Express, and SQL implementation. The human decisions were the scope (one seeded room), the open-seat emphasis, and keeping optional features out until the core flow worked. The result was verified with the smoke test, a two-browser walkthrough, and a production build — see “What was actually checked” above. Before submitting, replace this paragraph with one concrete change you personally made or one bug you caught, so the answer is specific.

## Scripts

| Location | Command | Does |
|---|---|---|
| `server/` | `npm run dev` | Start Express with Node watch mode |
| `server/` | `npm start` | Start Express for hosting |
| `server/` | `npm run smoke` | Run the 25-check API test |
| `client/` | `npm run dev` | Start Vite |
| `client/` | `npm run build` | Build production assets to `dist/` |
| `client/` | `npm run preview` | Preview the production build |
