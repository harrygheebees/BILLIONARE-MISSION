# Billion Mission

A personal mission-control dashboard tracking progress toward **$1,000,000,000 by December 31, 2030**.

## Run locally

```bash
npm install
npm run dev
```

Opens at http://localhost:5173

## Deploy to Netlify

**Option A — drag and drop (fastest, no Git needed)**
1. `npm install`
2. `npm run build` — this creates a `dist/` folder
3. Go to https://app.netlify.com/drop and drag the `dist` folder onto the page
4. Netlify gives you a live URL immediately

**Option B — connect a Git repo (recommended for ongoing edits)**
1. Push this folder to a new GitHub repo
2. In Netlify: **Add new site → Import an existing project** → pick the repo
3. Build settings are already set via `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Click **Deploy** — every future push redeploys automatically

## Notes

- Data (your wealth entries) is saved in the browser's `localStorage`, so it persists between visits on the same device/browser but won't sync across devices. If you want it to sync across devices later, swap the `localStorage` calls in `src/App.jsx` for a small backend (e.g. Supabase, Firebase, or a simple API) — the read/write logic is isolated in two `useEffect` hooks near the top of the component.
- All calculations (progress, required pace, projections, milestones) are computed live in the browser from your entries — nothing is hardcoded except the $1B goal and the Dec 31, 2030 deadline, both near the top of `src/App.jsx`.
