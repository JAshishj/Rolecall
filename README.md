# RoleCall

**A club staffing board that keeps the empty seat in plain sight.**

RoleCall was built for the ISTE recruitment task: a one-day MVP that answers one question at a glance — *which workshop role still needs a person?* Organisers can now create their own room, add workshops and roles, and see the contact details of everyone who joined.

- **Live demo:** **not deployed yet.** Add the Vercel URL here after the deploy steps below.
- **Demo room:** `DEMO-1234` · board: `https://YOUR-FRONTEND.vercel.app/rooms/DEMO-1234`
- **Demo admin key:** `demo-admin-key-2026` · dashboard: `https://YOUR-FRONTEND.vercel.app/admin/DEMO-1234`

![RoleCall board with Asha on the Explainer seat and five seats still open](docs/board-claimed.png)

## The demo in 45 seconds

1. Open the demo board. The seeded room is **ISTE Winter Workshops** with one Figma workshop and three roles: Explainer (1 seat), PPT Creator (2), Volunteer (3).
2. Add **Asha**, an email, and a phone number, then claim the Explainer seat.
3. Open the same board in a second browser (or an incognito window) and press **Refresh**. Explainer now reads **Full** and shows **Asha**.
4. Release the seat from the first browser. Refresh the second board: the seat is open again, and a different person can claim it.

Now go back to the home page and create a room. You land in its **admin dashboard** with a saved admin key. Add a workshop, add roles and seats, then open the public board and join as a member. The dashboard shows each member's email, phone, and claimed roles. Only the organiser sees those contacts; the public board shows names and member IDs only.

The board also refreshes itself every five seconds. The **Refresh** button stays available for the demo.

![RoleCall admin dashboard with a workshop, a role, and a member's contact details](docs/admin-dashboard.png)

## What the app does

| Area | What works |
|---|---|
| Public board | Room code lookup, workshop and role list, open-seat counts, names of current claimants |
| Member joining | Name, email, and phone validation; browser-local token; join once per browser |
| Claiming | Claim an open seat, release your own seat, race-safe last-seat handling |
| Room creation | Create a room from the home page; a random room code and admin key are generated |
| Admin dashboard | Add workshops, add roles with capacities, delete empty roles/workshops, view members and contacts |
| Privacy | Public API returns only member IDs and names; email and phone require the admin key |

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
| Browser | React 19, Vite, React Router, Tailwind CSS 4 | `Frontend/` |
| Data fetching | TanStack Query for board/admin queries, mutations, caching, and refetching | `Frontend/src/hooks/`, `Frontend/src/Context/QueryProvider.jsx` |
| Server | Node.js, Express 4, `cors` | `Backend/server.js`, `Backend/routes/` |
| Storage | PostgreSQL via `pg` | `Backend/config/db.js`, `Backend/schema.sql` |
| Member identity | Random token from Node `crypto`, SHA-256 hash stored in the database | `Backend/config/security.js`, `Backend/middleware/verifyMember.js` |
| Admin identity | Separate random admin key, also stored as a SHA-256 hash | `Backend/middleware/verifyAdmin.js` |
| Updates | Query invalidation after writes, 5-second polling, and a Refresh button | `Frontend/src/hooks/useBoard.js` |

The app is a layered client-server monorepo. The backend follows a route → middleware → controller flow with raw SQL and no ORM. The frontend groups files by type: all HTTP calls live under `src/api/`, React Query hooks under `src/hooks/`, and route-level components under `src/Pages/`. TanStack Query remains the only server-state layer, used for loading/error states, caching, and refetching after a write.

## How one click moves through the app

1. **`Frontend/src/components/RoleCard.jsx`** — the Claim button calls the handler passed from `Board.jsx`.
2. **`Frontend/src/Pages/Board.jsx`** — `handleClaim` calls the `useBoard` mutation hook with the member token.
3. **`Frontend/src/api/roles.js`** — `claimRole` sends `POST /api/roles/:id/claim` with `x-member-token`.
4. **`Backend/routes/roles.js`** — routes the request through `verifyMember`, which finds the member from the token.
5. **`Backend/controllers/rolesController.js`** — opens a transaction, locks the role row with `SELECT ... FOR UPDATE`, counts existing claims, inserts only if a seat is free, then commits or rolls back.
6. **`GET /api/rooms/:code`** — `roomsController.js` rebuilds the board from `claims` joined to `members`, so the next fetch shows the new name.
7. **TanStack Query** — invalidates the board query after the mutation, so the UI redraws from fresh server data.

### The last-seat race

Two people can tap the last seat together. The role row is locked before the count, so the second transaction waits and then sees the updated count. For release, the `DELETE` only matches the authenticated member's own row. The smoke test checks this by firing both claims at once.

### The admin flow

1. `POST /api/rooms` creates a room, a room code, and a one-time admin key. `roomsController.js` stores only the key hash.
2. The browser saves the key in `localStorage` and opens `/admin/:code`.
3. Every admin request sends `x-admin-token`. `Backend/middleware/verifyAdmin.js` hashes it and compares it with the room's stored hash.
4. The admin dashboard loads `GET /api/admin/rooms/:code`, which is the only endpoint that returns member email and phone. It is handled by `adminController.js`.
5. Adding or deleting workshops and roles uses plain SQL in `adminController.js`. A role or workshop with claims cannot be deleted; the member must release the claim first.

## File map

```text
rolecall/
  README.md
  .gitignore
  Frontend/
    package.json
    .env.example
    index.html
    vite.config.js
    vercel.json              # SPA fallback for /rooms/:code and /admin/:code
    public/favicon.svg
    src/
      main.jsx               # React root and providers
      App.jsx                # route table
      index.css              # Tailwind import and design tokens
      api/
        client.js            # base URL, JSON headers, fetch error handling
        rooms.js             # room and board requests
        roles.js             # claim and release requests
        admin.js             # admin dashboard requests
      hooks/
        useBoard.js          # board query plus join/claim/release mutations
        useCreateRoom.js     # room creation mutation
        useAdmin.js          # admin query and workshop/role mutations
        useStoredMember.js   # browser-local member identity
        useAdminToken.js     # browser-local admin key
      Context/
        QueryProvider.jsx    # TanStack Query client/provider
      components/
        Wordmark.jsx
        RoleCard.jsx         # capacity, claimants, claim/release button
        AdminWorkshop.jsx    # one workshop, its roles, add/delete controls
        AdminKeyForm.jsx     # admin key gate
      Pages/
        Home.jsx
        Board.jsx            # join form, workshops, polling, feedback
        Admin.jsx            # admin dashboard and members table
        NotFound.jsx
      data/
        constants.js         # demo code and polling interval
        styles.js            # shared Tailwind button/badge/field classes
  Backend/
    package.json
    .env.example
    server.js                # app entry: CORS, JSON, routes, error handlers
    config/
      env.js                 # dotenv, port, origins, database settings
      db.js                  # pg pool
      security.js            # hashing, room-code, and token helpers
    middleware/
      asyncHandler.js        # forward rejected promises to Express
      errorHandler.js        # JSON 404 and 500 responses
      verifyMember.js        # x-member-token lookup
      verifyAdmin.js         # x-admin-token check
      validate.js            # room, join, workshop, role validation
    routes/
      health.js
      rooms.js
      roles.js
      admin.js               # admin router with verifyAdmin attached
    controllers/
      healthController.js
      roomsController.js     # room creation, board load, joining
      rolesController.js     # claim transaction and release query
      adminController.js     # admin room view, workshop/role CRUD
    schema.sql
    seed.sql
    smoke-test.mjs           # 41 API checks, including the last-seat race
  docs/
    home.png
    admin-dashboard.png
    board-open.png
    board-claimed.png
    board-mobile.png
```

## Run it locally

**Prerequisites:** Node.js 20+ and PostgreSQL 14+ (local or a free Neon database).

1. Create a database and load the schema and demo seed:

   ```bash
   createdb rolecall
   psql -d rolecall -f Backend/schema.sql
   psql -d rolecall -f Backend/seed.sql
   ```

   With a hosted URL, pass the connection string instead:

   ```bash
   psql "$DATABASE_URL" -f Backend/schema.sql
   psql "$DATABASE_URL" -f Backend/seed.sql
   ```

   `schema.sql` is safe to re-run on a database created by the earlier version: it adds the new admin/contact columns with `alter table ... add column if not exists`. `seed.sql` only inserts `DEMO-1234` when it is absent, and adds the documented demo admin key if the old demo row had none.

2. Start the API:

   ```bash
   cd Backend
   npm install
   cp .env.example .env      # Windows: copy .env.example .env
   # set DATABASE_URL in .env
   npm run dev
   ```

   Expected output: `RoleCall API listening on http://localhost:4000`.

3. Start the client in another terminal:

   ```bash
   cd Frontend
   npm install
   cp .env.example .env      # VITE_API_URL=http://localhost:4000
   npm run dev
   ```

4. Open <http://localhost:5173>. Try the demo, or create a room and use the admin dashboard.

### Environment variables

| File | Variable | Purpose |
|---|---|---|
| `Backend/.env` | `DATABASE_URL` | PostgreSQL connection string |
| `Backend/.env` | `PORT` | API port, default `4000` |
| `Backend/.env` | `CLIENT_ORIGIN` | Allowed browser origin, e.g. `http://localhost:5173` |
| `Backend/.env` | `PGSSL` | Optional `true` when a host needs SSL but the URL does not say so |
| `Frontend/.env` | `VITE_API_URL` | API origin, e.g. `http://localhost:4000` |

Real `.env` files are ignored by git; only `.env.example` files are committed.

## API

| Route | Input | Response |
|---|---|---|
| `GET /health` | — | `200 {ok:true}` |
| `GET /api/rooms/:code` | Room code | `200` room name and workshops; claimants expose only `id` and `name` |
| `POST /api/rooms` | `{name}` | `201 {room:{id,code,name}, adminToken}`; creates a room |
| `POST /api/rooms/:code/join` | `{name,email,phone}` | `201 {memberId,token}`; validates all three fields |
| `POST /api/roles/:id/claim` | `x-member-token` | `201 {ok:true}`; `409` when already claimed or full |
| `DELETE /api/roles/:id/claim` | `x-member-token` | `204` after releasing the caller's own claim |
| `GET /api/admin/rooms/:code` | `x-admin-token` | `200` workshops plus members with email, phone, and roles |
| `POST /api/admin/rooms/:code/workshops` | `x-admin-token`, `{title}` | `201` new workshop |
| `POST /api/admin/rooms/:code/workshops/:id/roles` | `x-admin-token`, `{name,capacity}` | `201` new role |
| `DELETE /api/admin/rooms/:code/workshops/:id/roles/:roleId` | `x-admin-token` | `204`; `409` if the role has claims |
| `DELETE /api/admin/rooms/:code/workshops/:id` | `x-admin-token` | `204`; `409` if any role in it has claims |

Short JSON errors are returned for bad input (`400`), a missing/invalid member or admin token (`401`), and missing rooms or inaccessible roles (`404`). The public board never returns tokens, token hashes, emails, or phone numbers.

## Data model

| Table | Columns |
|---|---|
| `rooms` | `id`, `code` unique, `name`, `admin_token_hash` |
| `workshops` | `id`, `room_id`, `title` |
| `roles` | `id`, `workshop_id`, `name`, `capacity` (positive) |
| `members` | `id`, `room_id`, `name`, `email`, `phone`, `token_hash` unique |
| `claims` | `role_id`, `member_id`, composite primary key |

Each claims row is one occupied seat. Open seats are derived as `capacity - count(claims)`, never stored, so the number cannot drift out of sync.

## Security and privacy choices

- Member tokens and admin keys are random 256-bit values. The database stores only SHA-256 hashes, so a database read does not reveal a usable credential.
- The public board endpoint deliberately selects only `m.id` and `m.name`. Contact details are returned only by the admin endpoint after the key check.
- Admin keys live in `localStorage`, like member tokens. The admin dashboard has **Show key** and **Copy key** controls so the organiser can move to another browser. Clearing browser storage or losing the key locks you out; there is no email-based recovery.
- All claims and admin writes are validated on the server, not only in React.
- This is a one-day demo, not a production system: contacts are stored in plain text, there is no rate limiting, no audit log, no password reset, and the seeded demo admin key is public on purpose.

## What was actually checked

- **API smoke test:** `cd Backend && npm run smoke` against local PostgreSQL 18 — **41/41 passed**. It covers health, the seeded board, room creation and admin keys, admin authorization, workshop/role creation, public-board privacy, joining with name/email/phone, invalid contact fields, missing/invalid tokens, claiming, duplicate claims, a full role, foreign release, own release, the simultaneous last-seat race (one `201`, one `409`, exactly one row), admin contact visibility, and the refusal to delete a role or workshop that still has claims.
- **Browser walkthrough:** Chrome driven through isolated browser contexts — **22/22 checks passed**: create a room, add a workshop and a two-seat role, open the public board, join with contact details, claim a seat, reopen the admin dashboard, see the member's contact details and role, reveal the admin key, claim the demo Explainer seat in a second context, release it, reject a bad email inline, and check mobile layouts. No browser console errors.
- **Mobile layout:** 390 × 844 viewport, no page-level horizontal overflow on the board or admin dashboard. Screenshot in `docs/board-mobile.png`.
- **Production build:** `cd Frontend && npm run build` completed; Vite output was 334.87 kB JS (103.18 kB gzipped) and 24.56 kB CSS (5.84 kB gzipped).
- **Seed idempotency:** ran `schema.sql` and `seed.sql` again after the changes; still one demo room, one workshop, three roles, and the demo admin key.

**Not checked:** a hosted deployment (no hosting credentials were available while building), Safari/Firefox, load testing, or abuse/rate-limit behaviour. The browser walkthrough was a one-off script run during the build; the repeatable test committed to the repo is the API smoke test.

## Rough edges and future work

- **The admin key is the only account.** It is created once and stored in `localStorage`. There is no email recovery, multi-user admin team, or password reset. The dashboard can show and copy the key so it can be moved, but losing it means losing admin access.
- **No member editing or admin override.** A member cannot fix a typo in their email after joining, and an organiser cannot release a claim from the dashboard. Both need direct database access today.
- **No workshop/role editing.** You can add and delete, but not rename a workshop, rename a role, or change its capacity after creation.
- **Contact details are stored in plain text.** That is acceptable for this local demo but would need encryption-at-rest, retention rules, and an access audit in a real club deployment.
- **Identity is browser-local.** Clearing storage or switching browsers loses the ability to release your own seat.
- **No rate limiting or abuse controls.** Anyone can create a room, and anyone with a room code can read public names. A production version would need rate limits, moderation, and probably invite-only organiser accounts.
- **Polling, not push.** Updates arrive every five seconds or on Refresh. Fine for one workshop board, not for a large live event.
- **Names are not unique.** Two people can both join as “Asha”; the board shows both claims.
- **Room deletion is missing.** Test rooms accumulate in a local database. A real dashboard would need an archive/delete-room action.

Future work, deliberately left out: organiser accounts and login, member profile editing, moving people between roles, CSV export, QR codes, email/WhatsApp notifications, skill matching, and real-time updates.

## Deploy (free plans)

The app is ready for the existing Vercel + Render + Neon setup. Order matters because each side needs the other's final URL.

1. **Neon:** create a project and copy the connection string. In the Neon SQL editor, run the contents of `Backend/schema.sql`, then `Backend/seed.sql`.
2. **Render:** create a Web Service from this repository with **root directory `Backend`**, build command `npm install`, start command `npm start`, and health check path `/health`.
   - Set `DATABASE_URL` to the Neon string.
   - Set `CLIENT_ORIGIN` to the Vercel URL once it exists. Until then, use a placeholder and update it after step 3.
   - A Neon URL is detected automatically for SSL. If another host needs SSL, set `PGSSL=true`.
3. **Vercel:** import the repository with **root directory `Frontend`**, framework Vite, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to the Render URL (no trailing slash). `Frontend/vercel.json` supplies the SPA rewrite so direct `/rooms/DEMO-1234` and `/admin/DEMO-1234` links work.
4. Set Render's `CLIENT_ORIGIN` to the final Vercel origin and redeploy the API. CORS must match exactly.
5. Open the hosted board, create a room, and run the two-browser walkthrough. Replace the live links at the top of this README. For the seeded room, the admin key is `demo-admin-key-2026`.

Free Render services sleep. Open `/health` or the board a minute before the demo so the first request is not a cold start.

## One surprise worth remembering

I expected “count the rows, insert if there is room” to be enough. Then I thought about two people tapping the single Explainer seat at the same time: both requests could count zero and both insert. The fix was to take one connection, begin a transaction, lock the role row with `SELECT ... FOR UPDATE`, count, insert, and commit. The smoke test now fires both claims together and asserts one `201` and one `409`, so the protection is demonstrated rather than assumed.

The same idea applies to deletion: an admin deleting a role or workshop locks the role row and checks claims first, so a claim cannot slip in between the check and the delete.

## 90-second walkthrough

| Time | Show | Say |
|---|---|---|
| 0–15 s | Open the seeded Figma workshop. | “Imagine we have volunteers for a workshop, but nobody has agreed to explain the exercises. RoleCall makes that gap the loudest thing on the board.” |
| 15–35 s | Point at Explainer · 1 seat open. Join as Asha with an email and phone, claim it, then refresh the second browser. | “Every role has a fixed number of seats. The organiser also gets a way to contact the person if plans change, but the public board only shows the name.” |
| 35–50 s | Release the seat from the first browser. | “Open seats are calculated from saved claims, not stored separately. Deleting Asha's claim makes the seat available again, and the count cannot drift.” |
| 50–70 s | Go home, create a room, add a workshop and a role in the admin dashboard. | “The dashboard is the organiser side. Creating a room returns a private admin key; the browser saves it. The public side only needs the room code.” |
| 70–90 s | Show the member table with contact details. | “The dashboard is the only place email and phone appear. A role with claims cannot be deleted, and the last-seat race is protected by a database transaction.” |

### Follow-up answers to practise

- **Why use this alongside WhatsApp?** Chat is for discussing the event. This board answers one specific question in one glance: which role still needs a person, and how many?
- **Why store claims separately?** A claim links one member to one role. Asha can take two roles, and a role can have several members, so each link is its own row.
- **What if two people take the last seat together?** The server locks the role row during the check and insert. The second request waits, then sees the updated count. I tested it with simultaneous requests in `Backend/smoke-test.mjs`, not just one-after-another clicking.
- **Why not put email and phone on the public board?** The board is visible to anyone with the room code. Contact details are personal data, so they go only through the admin endpoint, which requires a separate key. I also check that the public payload does not contain the test email or phone.
- **Why TanStack Query?** It handles server state without a hand-written loading/error/refetch layer: queries cache the board, mutations invalidate that cache after a claim, and the admin dashboard refreshes after every workshop or role change. The server stays the source of truth.
- **Why Tailwind?** It keeps the styling next to the component and makes the open/full states easy to read in the JSX. The design tokens live in `Frontend/src/index.css`, so colours and fonts are changed in one place.
- **How was AI used?** This MVP was built from a one-day plan with an AI coding assistant. The assistant generated most of the React, Express, and SQL implementation. The human decisions were the scope, the open-seat emphasis, the contact-field privacy rule, and keeping the admin flow small. The result was verified with the smoke test, a browser walkthrough, and a production build — see “What was actually checked” above. Before submitting, replace this paragraph with one concrete change you personally made or one bug you caught, so the answer is specific.

## Scripts

| Location | Command | Does |
|---|---|---|
| `Backend/` | `npm run dev` | Start Express with Node watch mode |
| `Backend/` | `npm start` | Start Express for hosting |
| `Backend/` | `npm run smoke` | Run the 41-check API test |
| `Frontend/` | `npm run dev` | Start Vite |
| `Frontend/` | `npm run build` | Build production assets to `dist/` |
| `Frontend/` | `npm run preview` | Preview the production build |
