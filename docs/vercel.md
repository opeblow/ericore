# Deploy the Command Center on Vercel

This deployment keeps the existing Node.js API and its SQLite database on a host with a persistent disk, and serves the static Command Center from Vercel. Vercel proxies `/api/*` and `/health/*` to the API so the browser keeps a single same-origin session.

Do not deploy the API itself as a Vercel Function. The current persistence layer uses `node:sqlite` and a writable SQLite/WAL filesystem; Vercel Functions have an ephemeral filesystem and do not provide durable storage for that design.

## Deploy the API first

Use the existing Render service or another Node.js host with a persistent disk:

- Start command: `npm start`
- Health check: `/health/ready`
- Persistent disk: `/data`
- `APP_URL`: the API's public HTTPS origin, such as `https://ericore.onrender.com`
- `DATABASE_PATH`: `/data/ericore.sqlite`
- `DRY_RUN=true`
- `SUPERVISED_LIVE=false`
- `LIVE_SUBMIT_ENABLED=false`

Do not put a Delphi API key in the Vercel project. The current public application has no live submit route and does not need that credential.

## Deploy the static frontend

Create a Vercel project from this repository with:

- Root Directory: `apps/command-center/web`
- Framework Preset: None / Other
- Build Command: provided by `vercel.json` (no compilation)
- Output Directory: provided by `vercel.json`
- Install Command: provided by `vercel.json` (no dependencies)

Add this environment variable in Vercel for **Production** and **Preview**:

| Variable | Value |
| --- | --- |
| `ERICORE_API_ORIGIN` | The API HTTPS origin only, for example `https://ericore.onrender.com` |

The value must not include a path, query, trailing slash, or credentials. The checked-in `vercel.json` and `api/proxy.js` route API and health requests to that origin.

Deploy from the web directory:

```bash
npm install -g vercel
vercel login
cd apps/command-center/web
vercel --prod
```

Alternatively, import the repository in the Vercel dashboard and set the root directory and environment variable there.

## Verify

Run these against the Vercel hostname:

```bash
curl --fail https://your-project.vercel.app/health/ready
curl --fail https://your-project.vercel.app/api/session
```

`/api/session` must return JSON with a boolean `needsSetup`. Then open the landing page, create the one-time owner account, sign out, sign in, and confirm the workspace loads.

The proxy forwards session cookies and CSRF headers, and rewrites the upstream `Origin` to the API origin so the API's same-origin checks continue to work. The API's rate limiter sees the Vercel proxy address, which is acceptable for this single-operator deployment but is not a substitute for an edge WAF.

EventSource streaming is not supported through the serverless proxy. The frontend detects the failed stream and falls back to polling `/api/status` every 15 seconds.

## Troubleshooting

- **`Could not resolve workspace` / `Missing devEngines.packageManager`:** Vercel detected Turbo from the monorepo parent. This frontend does not need Turbo. Set the project Root Directory to `apps/command-center/web`; the web `vercel.json` explicitly overrides install and build so Vercel does not run Turbo. If the Vercel project was created from an older commit, redeploy after pulling the current files.
- **`Unknown env config "cache-dir"`:** this is an npm configuration warning, not a deployment failure.
- **`/api/session` returns a proxy error:** check that `ERICORE_API_ORIGIN` is the API origin only, with no path or trailing slash, and that the API's `APP_URL` matches that origin.

## Scope

- Vercel hosts the static UI and proxy only.
- The API, SQLite database, sessions, audit chain, and source snapshots remain on the persistent-disk host.
- This is still a single-operator dry-run workbench.
- A full Vercel-hosted backend requires a durable database migration, such as PostgreSQL, before it can replace the persistent Node service.
