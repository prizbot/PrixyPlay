# PrixyPlay

A personal multiplayer game platform for playing browser-based games with friends in real time. Create a room, share the code, and play together.

**Games included:**
- **Bingo** — 5×5 / 7×7 / 9×9 grids, random or custom cards, dynamic winning words (`BINGO` / `PLAYER` / `PRIXYPLAY`)
- **Drawing Game** — Skribbl-style real-time draw & guess, 10 rounds, live scoring
- **Sequence 13** — 2-player card game, race to arrange a full A–K sequence using a 52-card deck plus Jokers

Built to be extended: the auth system, room/lobby system, and WebSocket layer are shared by every game — adding a new game only means adding a new game module.

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, React Router, Socket.IO client, Framer Motion
**Backend:** Python, FastAPI, SQLAlchemy, Pydantic, JWT auth, python-socketio (WebSockets)
**Database:** SQLite by default (zero setup) — swap in PostgreSQL via `DATABASE_URL` for production

## Project Structure

```
backend/
  app/
    auth/          # register, login, JWT
    users/         # profile endpoint
    rooms/         # room creation, lobby, player limits
    websocket/      # Socket.IO server + all real-time event handlers
    games/
      bingo/
      drawing/
      sequence13/
    core/          # settings/config
    models.py, schemas.py, database.py, security.py, main.py
frontend/
  src/
    pages/         # Login, Register, Dashboard, Room, Profile
    components/    # game/, lobby/, layout/ — shared + per-game UI
    context/       # AuthContext, SocketContext
    services/      # api.js (REST client)
    utils/
```

## Local Development

**Backend**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
No database setup needed — it defaults to a local SQLite file created automatically on first run.

**Frontend**
```bash
cd frontend
npm install
npm run dev
```
Opens on `http://localhost:5173` and talks to the backend at `http://localhost:8000` by default.

---

## Deploying: Backend → Railway, Frontend → Vercel

### 1. Push to GitHub

Commit the whole project (the `.gitignore` already excludes `node_modules`, `__pycache__`, local `.db` files, and `.env`) and push it to a GitHub repo — both Railway and Vercel deploy directly from a repo.

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. Backend on Railway

1. **New Project → Deploy from GitHub repo**, select your repo.
2. Railway will try to detect the app at the repo root — set the **Root Directory** to `backend` in the service settings (Settings → Root Directory), since this is a monorepo with `backend/` and `frontend/` side by side.
3. **Add a PostgreSQL database**: in your Railway project, click **New → Database → PostgreSQL**. Railway automatically creates a `DATABASE_URL` variable — go to your **backend service's** Variables tab and reference it (Railway lets you do this with a variable reference, e.g. `${{Postgres.DATABASE_URL}}`), so your backend service also has a `DATABASE_URL` env var pointing at that database.
4. Add these additional environment variables to the backend service:
   | Variable | Value |
   |---|---|
   | `JWT_SECRET` | a long random string — generate one with `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |
   | `CORS_ORIGINS` | leave this for now, you'll fill it in after deploying the frontend (step 3) — comma-separated, no trailing slashes, e.g. `https://your-app.vercel.app` |
5. Railway auto-detects Python and installs `backend/requirements.txt`. The included `backend/Procfile` tells it how to start the app:
   ```
   web: uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```
6. Deploy. Once live, Railway gives you a public URL like `https://your-app.up.railway.app` — this is your backend URL, note it down for the next step.
7. Sanity check: visit `https://your-app.up.railway.app/api/health` — you should see `{"status":"ok"}`.

### 3. Frontend on Vercel

1. **New Project → Import** your GitHub repo.
2. Set **Root Directory** to `frontend`. Vercel auto-detects the Vite framework preset (build command `npm run build`, output directory `dist`) — the included `frontend/vercel.json` also handles client-side routing so refreshing `/room/ABC123` doesn't 404.
3. Add an environment variable:
   | Variable | Value |
   |---|---|
   | `VITE_API_BASE_URL` | your Railway backend URL from step 2.6, e.g. `https://your-app.up.railway.app` |
4. Deploy. Vercel gives you a URL like `https://your-app.vercel.app`.

### 4. Connect them: set CORS on the backend

Now that you have your Vercel URL, go back to Railway → your backend service → Variables, and set:

```
CORS_ORIGINS=https://your-app.vercel.app
```

(Add more origins comma-separated if you also want to allow `http://localhost:5173` for local testing against the deployed backend, or a custom domain later.) Redeploy the backend for the change to take effect — Railway restarts automatically when you save a variable.

### 5. Try it

Open your Vercel URL, register an account, create a room, and share the code. Both the REST API and the WebSocket connection go through the same `VITE_API_BASE_URL`, so once that and `CORS_ORIGINS` match up, everything — auth, lobby, and all three games — works end to end.

---

## Notes on the production setup

- **Database persistence**: Railway's Postgres plugin is a real managed database, so your data (accounts, room history, win/loss stats) persists across deploys. If you ever deploy the backend without adding Postgres, it'll fall back to SQLite — which works, but Railway's filesystem is ephemeral, so that data would be lost on every redeploy. Use Postgres for anything you want to keep.
- **JWT_SECRET**: don't reuse the default placeholder in production — anyone with it could forge login tokens. Generate a real random secret (command above) and only set it as an env var, never commit it.
- **CORS_ORIGINS**: this must exactly match the origin your frontend is actually served from (scheme + domain, no path, no trailing slash). If you add a custom domain on Vercel later, add it here too, comma-separated.
- **Scaling beyond one backend instance**: the current design keeps live room/game state in memory on the backend process. That's fine for a single Railway instance (the normal setup for a personal project), but if you ever scale to multiple backend instances, in-memory room state won't be shared between them — you'd need to pin traffic to one instance or move room state into something shared like Redis.
