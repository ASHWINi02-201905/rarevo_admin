# RAREVO Admin Panel (separate site)

Static site. No build step, nothing to install. It only talks to the backend API.

## Run locally
1. Start the backend (port 4000).
2. `npm run dev` then open http://localhost:3001

## Deploy on Render (Static Site)
1. Put this folder in a GitHub repo.
2. In `config.js` set:
   - `RV_API` = your backend URL, e.g. `https://rarevo-backend.onrender.com`
   - `RV_STORE_URL` = your store URL
3. Render → New → Static Site → pick the repo.
   - Build command: leave empty
   - Publish directory: `.` (or leave empty)
   (or use the included `render.yaml`)
4. In the **backend** `.env.local` / Render environment add:
   - `CORS_ORIGINS` = your admin URL (and store URL), comma separated, no trailing slash
   - `ADMIN_URL` = your admin URL (used in password-reset emails)
5. Open the admin URL and sign in.

Any other static host (Netlify, Vercel, GitHub Pages) also works: publish the folder itself.

## Role-based update (stage 1)
Added: permission-based loading and navigation, Home dashboard, Inventory, SKU search, order change confirmations.
Pending the backend source: Admin management, Audit logs.
Not tested against a backend yet.

### Local testing
Run the backend against a TEST database only, set its URL in config.js, then `node serve.js`.
Sign in as each role and check in the Network tab that no forbidden endpoint is requested.
Check Home figures, a stock update (including blank = unlimited) and an order status change.

## Live visitors + connecting the store (folder: store-integration/)
Store website and admin both talk to the same backend.
1. Admin: copy `store-integration/config.example.js` values into `config.js`.
2. Backend: already included (routes `/api/track/ping` and `/api/admin/visitors`). Just set `CORS_ORIGINS`.
3. Store: already connected in the store's `index.html` (tracker + sign-in identify).
4. Test: open Visitors in admin, then open the store in another tab. A row should appear within ~20 seconds.
`tracker.js` is also served from the admin site root, so the store can load it from your admin URL.
Tell your customers you track visits in your privacy policy. Name/email sent by the tracker are unverified.

## Admins and Audit log
Owners see two extra pages: **Admins** (add staff, change role, disable, set a temporary password) and **Audit log**.
The first Owner is created by the backend from `ADMIN_EMAIL` / `ADMIN_PASSWORD` the first time it starts.

## Settings
`config.js` holds `RV_API` (backend) and `RV_STORE_URL` (store). Live visitors need the backend routes `/api/track/ping` and `/api/admin/visitors`, which are included in the backend.
