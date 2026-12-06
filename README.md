# StreamFlix

## Live Website

- Website: [https://streamflix-f6ji.onrender.com](https://streamflix-f6ji.onrender.com)
- Health API: [https://streamflix-f6ji.onrender.com/api/health](https://streamflix-f6ji.onrender.com/api/health)
- Movies API: [https://streamflix-f6ji.onrender.com/api/movies](https://streamflix-f6ji.onrender.com/api/movies)

StreamFlix is a responsive movie and series catalogue served by one Express application. The original HTML/CSS/JavaScript is served from `templates/` and `static/`; Node.js serves the APIs and Supabase integration. `backend/app.py` is the old Flask/SQLite implementation and is not part of the production runtime.

## Run locally

Requirements: Node.js 22.x and npm.

1. Copy `.env.example` to `backend/.env`.
2. Set `SUPABASE_URL`, `SUPABASE_KEY` (Supabase anon/publishable key), `SUPABASE_SERVICE_ROLE_KEY` (server-only), and optionally `TMDB_API_KEY`.
3. In the project folder run:

   ```powershell
   npm --prefix backend ci
   npm --prefix backend start
   ```

4. Open `http://localhost:5000`.

The app uses the configured `PORT` when supplied and listens on `0.0.0.0` for hosting. If `TMDB_API_KEY` is not set, the movie catalogue is read from the Supabase `movies` table.

## Supabase setup

In Supabase **SQL Editor**, review and run [`backend/schema.sql`](backend/schema.sql). It uses additive `CREATE TABLE IF NOT EXISTS` statements, does not drop tables or delete existing records, and enables row-level security. Users are managed by Supabase Auth (`auth.users`); watchlist rows are restricted to the authenticated owner. The Node server reads with `SUPABASE_KEY` and uses `SUPABASE_SERVICE_ROLE_KEY` only for saving catalogue rows. Never expose the service-role key to the browser or commit it.

The existing movie catalogue is mapped from `id`, `title`, `description`, `genre`, `image_url`, `release_year`, and `rating`; `image_url` is used directly for posters. The watchlist API expects `watchlist.user_id` to be a Supabase Auth UUID and `movie_id` to reference `movies.id`. If your existing `watchlist` table differs, inspect and adapt it before applying SQL; do not drop or recreate tables containing user data.

## API

All API responses are JSON.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Process health check |
| GET | `/api/movies` | Catalogue (Supabase), or TMDB via the backend when configured |
| GET | `/api/movies?q=batman` | Search catalogue |
| GET | `/api/movies?type=Series` | Filter by type |
| POST | `/api/auth/signup` | Create Supabase Auth account (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Sign in (`email`, `password`); returns a session token |
| GET | `/api/auth/me` | Verify the signed-in user |
| POST | `/api/auth/logout` | Revoke the current Supabase session |
| GET | `/api/watchlist` | Read the signed-in user's list |
| POST | `/api/watchlist` | Add `{ "movie": { ... } }` with a Bearer access token |
| DELETE | `/api/watchlist/:movieId` | Remove an item with a Bearer access token |

Authenticated routes require `Authorization: Bearer <Supabase access token>`. Supabase email-confirmation settings may require account confirmation before login.

## Render deployment

1. Push the project source to the GitHub repository after reviewing its actual Git root and status. Never commit `.env`; `.gitignore` excludes local environment files and dependencies. If a root `.env` is already tracked, run `git rm --cached -- .env` from the correct repository root and commit that removal; it leaves the local file in place. Do not rewrite history without coordinating it.
2. In Render choose **New → Blueprint**, connect the repository, and select this `render.yaml`.
3. In the Render service environment, provide `SUPABASE_URL`, `SUPABASE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Set `TMDB_API_KEY` only if you want the backend to proxy TMDB. These are secret environment values and must not go into source control.
4. Deploy. Render runs `npm --prefix backend ci` and `npm --prefix backend start`. The service URL shown in the Render dashboard is the single public website/API URL.
5. Test `<render-url>/api/health` and `<render-url>/`. Render's free service may sleep when idle; the first request can take longer. Persistent data belongs in Supabase, not the service filesystem.

## Test

```powershell
node --check backend\server.js
node --check backend\routes\movieRoutes.js
node --check backend\routes\authRoutes.js
node --check backend\routes\watchlistRoutes.js
node --check static\js\script.js
npm --prefix backend test
npm --prefix backend start
```

With the server running, check the page, assets, health endpoint, and catalogue in a browser or with `Invoke-WebRequest`. Exercise signup/login and add/remove list operations using a test account. Database integration requires valid Supabase settings and the schema above.

## Credential rotation

The previously exposed TMDB key should be revoked/rotated in the **TMDB account API settings**. If the public GitHub `.env` ever contained working Supabase credentials, rotate/revoke the exposed key in **Supabase → Project Settings → API** (and rotate any other values present in that file). Update the local ignored `backend/.env` and Render environment variables with the replacement values. Removing a file from the latest GitHub revision does not erase it from Git history; clean history only with an explicitly coordinated repository-history rewrite.
