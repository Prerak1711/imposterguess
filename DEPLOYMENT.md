# Deployment Guide – Guess the Word Imposter

## Why `wss://imposterguess.vercel.app/ws` failed

Vercel serves static frontend builds and short-lived serverless functions — it does **not** run persistent stateful WebSocket servers. Previously, the frontend defaulted to `${window.location.protocol}//${window.location.host}/ws`, so the deployed Vercel app tried to open WebSockets against Vercel itself instead of your Render backend.

## Recommended Architecture

- **Frontend (Vercel):** Static Vite SPA at `https://imposterguess.vercel.app`
- **Backend (Render Web Service):** Standalone Bun + Express + `ws` server listening on `0.0.0.0:$PORT` with `/ws` upgrades, 25s keepalive pings, and `/api/*` REST routes

## 1. Deploy the Backend on Render

Create a **Web Service** on Render pointing to this repository:

- **Build Command:** `bun install --frozen-lockfile && bun run build`
- **Start Command:** `bun run start` (runs `bun server.ts` from `package.json`, resolving all extensionless TypeScript imports)
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV` = `production`
  - `ALLOWED_ORIGINS` = `https://imposterguess.vercel.app,https://*.vercel.app` (comma-separated; add any custom frontend domain here)
  - `PORT` is injected automatically by Render (the server binds to `0.0.0.0:${PORT}`).

Verify the Render service returns healthy JSON:

```bash
curl https://imposterguess.onrender.com/api/health
# Expected: {"ok":true,"time":...}
```

## 2. Configure the Frontend on Vercel

Open **Vercel Project → Settings → Environment Variables** and set:

- `VITE_WS_URL` = `wss://imposterguess.onrender.com/ws`
- `VITE_API_URL` = `https://imposterguess.onrender.com`
  *(If either is omitted on a `*.vercel.app` host, the frontend safely falls back to the standalone Render backend above instead of ever calling `wss://imposterguess.vercel.app/ws`.)*

Then trigger a **Redeploy** on Vercel so Vite bakes the environment variables into the production bundle.

> **Important:** Vite only exposes environment variables prefixed with `VITE_`, and changes take effect on the next build/redeploy.

## 3. Local Development

Leave `VITE_WS_URL` and `VITE_API_URL` unset in local `.env` files. Run:

```bash
npm run dev
```

The browser connects automatically to same-origin `ws://localhost:3000/ws` and `/api/*`.

## 4. Verification Checklist

1. `GET https://imposterguess.onrender.com/api/health` returns `{"ok":true,...}` and includes `Access-Control-Allow-Origin: https://imposterguess.vercel.app` after the updated `server.ts` is redeployed on Render.
2. Browser DevTools → Network → WS on `https://imposterguess.vercel.app` shows a `101 Switching Protocols` connection to `wss://imposterguess.onrender.com/ws` (NOT `imposterguess.vercel.app/ws`).
3. Create a room in Tab 1, join with the room code in Tab 2 & Tab 3, start the game, and confirm each player privately receives their secret word.
4. Briefly toggle offline in DevTools → verify the amber reconnecting banner appears with exponential backoff (capped at 8 attempts) and restores the room session automatically when back online.
