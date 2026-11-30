# Deploying wORGit on Vercel

One Vercel project serves everything from one address (for example `https://worgit.vercel.app`):

| Path | Goes to | What runs |
|---|---|---|
| `/api/...` | service `api` (`backend/`) | the Spring Boot backend, built from `backend/Dockerfile` (Vercel Container runtime) |
| everything else | service `web` (`frontend/`) | the Expo web app, built with `expo export` (static files; unknown paths get `index.html`) |

The routing is in `vercel.json` at the repository root. Because the app and the API share one address, the
browser calls `/api/...` on the same site (the web build uses `EXPO_PUBLIC_API_URL=/`).

Vercel's Container runtime and services are both in Beta (on every plan, Hobby included). Supabase stays as it is:
the database and the `org-media` bucket.

## Files
- `vercel.json` (repository root, next to `backend/` and `frontend/`)
- `backend/Dockerfile` and `backend/.dockerignore` (Java 21 image; the code targets Java 17)
- Add `.vercel` to the repository's root `.gitignore` if you use the Vercel CLI (it writes that folder).

## 1. Before the first deploy
1. Run `mvn test` in `backend/` (the Docker build skips tests) and `npm test` in `frontend/`.
2. Supabase connection for many short-lived server instances: in Supabase, Connect, copy the **Transaction
   pooler** string (port 6543) and turn it into a JDBC URL:
   `jdbc:postgresql://HOST:6543/postgres?currentSchema=worgit&prepareThreshold=0`
   (`prepareThreshold=0` is required with the transaction pooler). The user is `postgres.<project-ref>`.
3. Make a new JWT secret for production (PowerShell; it prints a random value, it is never saved):
   `$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`

## 2. Create the project
1. On vercel.com: Add New, Project, import your GitHub repository. Leave the root directory as the repository
   root: Vercel reads `vercel.json` and builds both services.
2. Environment variables (Project Settings, Environment Variables), for Production (and Preview if you use it):

| Name | Value |
|---|---|
| `WORGIT_DB_URL` | the JDBC URL from step 1.2 |
| `WORGIT_DB_USER` | `postgres.<project-ref>` |
| `WORGIT_DB_PASSWORD` | your database password |
| `WORGIT_JWT_SECRET` | the value from step 1.3 |
| `WORGIT_CORS_ORIGINS` | `https://YOUR-PROJECT.vercel.app` (add `,https://YOUR-PROJECT-*.vercel.app` for preview deployments, and your own domain if you add one) |
| `WORGIT_STORAGE_URL` | `https://REF.supabase.co` |
| `WORGIT_STORAGE_KEY` | your Supabase secret key (`sb_secret_...`) |

   Do not set `PORT` (the image listens on 80, Vercel's default). Mark the password, JWT secret and storage key
   as sensitive. None of these go in git.
3. Region: Vercel runs functions in `iad1` (Washington, D.C.) by default. Set the functions region (Project
   Settings, Functions) to the one nearest your Supabase region, for example Singapore if your database is in
   Singapore; every API call talks to the database, so distance adds up.
4. Deploy. The first build takes a few minutes (Maven downloads the dependencies once).

## 3. Check it
1. Open `https://YOUR-PROJECT.vercel.app`, log in as a student and as each staff role.
2. Upload a logo (Organizations, Edit) to check the storage key and bucket.
3. Function logs (Project, Logs) show the Spring Boot output if something fails.

## 4. Phone app (Expo Go)
Point the app at the deployed API: in `frontend/.env` put `EXPO_PUBLIC_API_URL=https://YOUR-PROJECT.vercel.app`,
then `npx expo start`. (Native apps are not limited by CORS.)

## Good to know
- **Cold start:** an instance with no traffic for 5 minutes is stopped. The next request starts Spring Boot again,
  so it can take several seconds; later requests are fast.
- **Login lock** (5 tries per 15 minutes) is kept in each instance's memory, so with several instances, or after a
  scale-down, it counts per instance.
- **Uploads** (up to 2 MB) fit Vercel's 4.5 MB request limit. Hobby functions get 2 GB of memory and up to 300 s per
  request; wORGit's requests take well under a second once warm.
- **Troubleshooting:**
  - 403 "Invalid CORS request" means the site's address is missing from `WORGIT_CORS_ORIGINS`.
  - 503 "We could not reach the database" means the DB variables or the pooler string are wrong, or the database is paused.
  - A failed build shows the Maven or Docker error in the build log.
