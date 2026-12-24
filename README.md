# MediaVault

A private media tracker for **games, movies, series, anime and books**, with a journal,
custom lists, profile stats, achievements, a yearly recap, friends and Steam playtime sync.

See [CHANGELOG.md](CHANGELOG.md) for the features of each version.

## Tech Stack

| Part | Built with |
|---|---|
| **Backend** | Python, FastAPI, SQLAlchemy 2, Pydantic 2, Alembic |
| **Frontend** | Next.js 16 static export, React 19, TypeScript, Material UI, Tailwind, Redux Toolkit + RTK Query |
| **Database** | PostgreSQL |

## External Services

**Hosting**

| Service | Used for |
|---|---|
| **Render** | Frontend (Static Site) and backend (Web Service) |
| **Neon** | PostgreSQL database |
| **Cloudflare R2** | Profile pictures |
| **Cloudflare Workers** | Pings the backend every 10 minutes so Render doesn't put it to sleep |
| **GitHub Actions** | Tests on every push, nightly database backup, migrations |

**Integrations**

| Service | Used for |
|---|---|
| **IGDB** (via Twitch) | Games: search, details, covers |
| **TMDB** | Movies, series and anime: search, details, seasons, covers |
| **Open Library** | Books: search, details, covers |
| **Steam** | Playtime sync from a linked Steam profile |

## Project Structure

```
backend/
  app/
    core/        Database, auth, security, migrations runner
    models/      SQLAlchemy tables
    schemas/     Pydantic request/response models
    routers/     One API router per area (mounted under /api)
    services/    Domain logic
      external/      IGDB, TMDB, Open Library and Steam clients
      achievements/  Achievement tracks, evaluation, XP and levels
  migrations/    Alembic revisions
  tests/         Mirrors app/
frontend/src/
  app/           Routes (pages)
  components/    One folder per feature, plus layout/, auth/ and common/
  redux/         RTK Query endpoints (api/) and UI state (slices/)
  types/         Shared TypeScript types
  i18n/          English and German texts
  utils/, lib/   Helpers, theme, palette, icons, constants
keepalive/       Cloudflare Worker that keeps the backend awake
```

## Local Setup

### 1. Environment variables

Copy `.env.example` to `.env` in the **repo root** (not in `frontend/` or `backend/`) and fill it in.
The comments in `.env.example` explain every value.

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `AUTH_SECRET` | Signs login tokens. Generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Changing it logs everyone out. |
| `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` | IGDB runs on Twitch credentials. Create a *Confidential* app at https://dev.twitch.tv/console/apps and generate a Client Secret. |
| `TMDB_ACCESS_TOKEN` | The **API Read Access Token** (not the v3 API key) from https://www.themoviedb.org/settings/api |
| `STEAM_API_KEY` | https://steamcommunity.com/dev/apikey |
| `NEXT_PUBLIC_API_URL` | Backend URL + `/api`. Locally: `http://127.0.0.1:8000/api` |
| `S3_*` | Cloudflare R2 bucket for profile pictures. `S3_ENDPOINT_URL` is the account endpoint, `S3_PUBLIC_BASE_URL` the bucket's public `r2.dev` URL or custom domain. `avatars/*` must be publicly readable. |

### 2. Backend

```bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1        # Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

| | |
|---|---|
| API | http://127.0.0.1:8000 |
| Healthcheck | http://127.0.0.1:8000/health |
| API docs (Swagger) | http://127.0.0.1:8000/docs |

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at http://localhost:3000.

After the first setup, `.\dev.ps1` in the repo root starts backend and frontend together.

## Database Migrations

Migrations are versioned with Alembic (`backend/migrations/versions/`) and do **not** run on
API startup. A push to `main` that changes `backend/migrations/` applies them to the Neon
database by itself: `.github/workflows/db-migrate.yml` makes a backup first, then migrates.

New code reads new columns in every query, so it must not go live before the migration is done:

* **Render waits (recommended).** Set **Settings → Auto-Deploy → After CI Checks Pass** on both
  Render services once. Render then deploys a push only after all workflows of that commit are
  green. If the tests, the backup or the migration fail, the old version keeps running. No new secret is needed.
* **Render set to "On Commit".** Push the migration alone first. Push the code that uses it only
  after **Database migration** is green.

Either way the old code runs on the new schema for a few minutes. A revision may therefore add
things, but only remove what the code that is live no longer reads.

To run the migrations by hand:

```bash
cd backend
python -m app.core.migrations   # same as: alembic upgrade head
```

* This uses `DATABASE_URL` from the root `.env`, so it updates the same Neon database that Render uses.
* Running migrations twice is safe.
* `alembic current` shows a database's version, `alembic history` lists all versions.

> **Warning:** Never run `python -m app.core.migrations` from a checkout older than the switch to
> Alembic against a database that is already on Alembic. The old script drops `media_entries.created_at`.

## Backups

`.github/workflows/db-backup.yml` backs up the Neon database every night at 02:17 UTC.
Each run stores the dump **encrypted** (AES-256) as a workflow artifact for 30 days, then
restores it into a throwaway Postgres and compares row counts with the live database. If only
that last step fails, the backup is stored but suspect: run the workflow again.
Start it by hand under **Actions → Database backup → Run workflow**.

It needs two repository secrets (**Settings → Secrets and variables → Actions**):

* `DATABASE_URL`: the Neon connection string
* `BACKUP_PASSPHRASE`: keep a copy in your password manager. Without it the backups can't be decrypted.
  The repo is public, so anyone with a GitHub account can download the encrypted file: use a long random one.

**Not covered**

* Profile pictures (Cloudflare R2). After a restore, pictures uploaded since then or deleted meanwhile don't match.
* The environment variables on Render and the GitHub secrets. Keep `AUTH_SECRET`, the API keys and
  the passphrase in your password manager.
* Quiet periods: GitHub switches scheduled workflows of a public repository off after **60 days
  without a commit**, and artifacts are deleted after 30 days. Then there is no backup at all. Switch
  it on again under **Actions → Database backup → Enable workflow**, or push a commit in time.

**Restore**

1. Download the artifact from the workflow run and unzip it.
2. Decrypt: `gpg --output mediavault.dump --decrypt mediavault_<date>.dump.gpg`
3. In Neon, create a new branch to restore into, so the current data stays untouched.
4. Restore: `pg_restore --no-owner --no-privileges --dbname="<connection string of the new branch>" mediavault.dump`
5. Check the data, then point `DATABASE_URL` (locally and on Render) at the restored branch.

## Deployment

**Render** needs two services:

| Service | Type | Setup |
|---|---|---|
| Frontend | Static Site | Publishes `frontend/out`. Set `NEXT_PUBLIC_API_URL` to the Web Service URL + `/api` (not the Static Site hostname). |
| Backend | Web Service | Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set the backend variables from the root `.env`. |

Set **Auto-Deploy** to **After CI Checks Pass** on both, see [Database Migrations](#database-migrations).

The backend must run as one process: the limits on wrong passwords and sign-ups are kept in memory.
They read the visitor's address from the `CF-Connecting-IP` header, which Cloudflare sets in front of Render.

**Optional: site and API on one address.** Browsers then need no CORS permission requests at all.
The code supports both ways; Render users report that such a rewrite can also be slower, so measure first:

1. Render → Static Site → Redirects/Rewrites → add source `/api/*`, destination
   `https://<web service>.onrender.com/api/*`, action **Rewrite**. This alone changes nothing for users.
2. Open the site, press F12, log in and run this in the console a few times, once with `'/api/users/me'` and once
   with `'https://<web service>.onrender.com/api/users/me'` (ignore the first run of each):
   `t = performance.now(); await fetch('/api/users/me', { headers: { Authorization: 'Bearer ' + localStorage.mediavault_token } }); performance.now() - t`
3. Only if `/api` is not slower: set `NEXT_PUBLIC_API_URL` of the static site to `/api` and redeploy it. Then check
   saving an entry, deleting one and uploading an avatar. To go back, restore the old value and redeploy.

**Keepalive worker:** the health URL and schedule are in `keepalive/wrangler.toml`. Deploy changes with:

```bash
cd keepalive
npx wrangler login    # once
npx wrangler deploy
```
