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
