# RoleCall

**A club staffing board that keeps the empty seat in plain sight.**

RoleCall answers one question at a glance — *which workshop role still needs a person?* Organisers create rooms, add workshops and roles, and see who has joined; the public board shows only names, while contact details live behind the admin key.

- **Live demo:** Not deployed yet. Add the Vercel URL after running the deployment steps below.
- **Demo room:** `DEMO-1234` · Board: `https://rolecall-beta.vercel.app/rooms/DEMO-1234`
- **Demo admin key:** `demo-admin-key-2026` · Dashboard: `https://rolecall-beta.vercel.app/admin/DEMO-1234`

## The demo in 45 seconds

1. Open the demo board. The seeded room is **ISTE Winter Workshops** with one Figma workshop and three roles: Explainer (1 seat), PPT Creator (2), Volunteer (3).
2. Add **John**, an email, and a phone number, then claim the Explainer seat.
3. Open the same board in a second browser (or an incognito window) and press **Refresh**. Explainer now reads **Full** and shows **John**.
4. Release the seat from the first browser. Refresh the second board: the seat is open again, and a different person can claim it.

Now go back to the home page and create a room. You land in its **admin dashboard** with a saved admin key. Add a workshop, add roles and seats, then open the public board and join as a member.

The board also refreshes itself every five seconds. The **Refresh** button stays available for the demo.

## What the app does

| Area | What works |
|---|---|
| Public board | Room code lookup, workshop and role list, open-seat counts, names of current claimants |
| Member joining | Name, email, and phone validation; browser-local token; join once per browser |
| Claiming | Claim an open seat, release your own seat, race-safe last-seat handling |
| Room creation | Create a room from the home page; a random room code and admin key are generated |
| Admin dashboard | Add workshops, add roles with capacities, delete empty roles/workshops, view members and contacts |
| Privacy | Public API returns only member IDs and names; email and phone require the admin key |

## Design rationale

The important thing on the screen is the job that **still needs a person**, not the people who already volunteered.

- Open roles get a vermilion **“N seats open”** badge and a coloured left rule.
- Empty roles say **“No one yet — this is the gap.”**
- The header and each workshop show the remaining open-seat count.
- Full roles recede into a quieter grey card.

That single design choice is the idea worth demonstrating and defending: an organiser opening the board should spot “needs one explainer” immediately.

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

The app is a layered client–server monorepo. The backend follows a route → middleware → controller flow with raw SQL and no ORM.

## The claim flow

1. **`Frontend/src/components/RoleCard.jsx`** — the Claim button calls the handler passed from `Board.jsx`.
2. **`Frontend/src/Pages/Board.jsx`** — `handleClaim` calls the `useBoard` mutation hook with the member token.
3. **`Frontend/src/api/roles.js`** — `claimRole` sends `POST /api/roles/:id/claim` with `x-member-token`.
4. **`Backend/routes/roles.js`** — routes the request through `verifyMember`, which finds the member from the token.
5. **`Backend/controllers/rolesController.js`** — opens a transaction, locks the role row with `SELECT ... FOR UPDATE`, counts existing claims, inserts only if a seat is free, then commits or rolls back.
6. **`GET /api/rooms/:code`** — `roomsController.js` rebuilds the board from `claims` joined to `members`, so the next fetch shows the new name.
7. **TanStack Query** — invalidates the board query after the mutation, so the UI redraws from fresh server data.

### The last-seat race

Two people can tap the last seat together. The role row is locked before the count, so the second transaction waits and then sees the updated count. For release, the `DELETE` only matches the authenticated member's own row.

### The admin flow

1. `POST /api/rooms` creates a room, a room code, and a one-time admin key. `roomsController.js` stores only the key hash.
2. The browser saves the key in `localStorage` and opens `/admin/:code`.
3. Every admin request sends `x-admin-token`. `Backend/middleware/verifyAdmin.js` hashes it and compares it with the room's stored hash.
4. The admin dashboard loads `GET /api/admin/rooms/:code`, the only endpoint that returns member email and phone.

## Verification

- **API smoke test:** `cd Backend && npm run smoke` — **41/41 passed**, including the simultaneous last-seat race (one `201`, one `409`, exactly one row).
- **Browser walkthrough:** Chrome-driven — **22/22 checks passed**, no console errors.
- **Production build:** `cd Frontend && npm run build` — completed.

