# Cloudflare Pages frontend with Node API backend

The static Command Center can be served by Pages. The authenticated API remains the repository's Node.js service and must run on a host with persistent storage for its SQLite database. Pages Functions forward `/api/*` and `/health/*` requests to that service while preserving the browser's same-origin cookies and Origin header.

## Deploy the API

Deploy this repository as a Node service on a host that provides a persistent disk. Use the repository root and:

- Build/install command: `npm ci`
- Start command: `npm start`
- Health check: `/health/ready`
- Runtime: Node.js 22.5 or newer
- Persistent disk mount: `/data` (or another writable mount)

Set these service variables. Use the host-provided `PORT` value.

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `APP_URL` | `https://ericore.pages.dev` (or the Pages custom domain) |
| `DATABASE_PATH` | `/data/ericore.sqlite` |
| `SESSION_SECRET` | Fresh random secret, at least 32 characters |
| `CSRF_SECRET` | A different fresh random secret, at least 32 characters |
| `DRY_RUN` | `true` |
| `SUPERVISED_LIVE` | `false` |
| `LIVE_SUBMIT_ENABLED` | `false` |

Do not put the database on ephemeral filesystem storage. Do not configure a Delphi API key; this application has no live submitter.

## Configure Cloudflare Pages

Connect the repository as a Pages project and use:

- Framework preset: None / Other
- Root directory: repository root (leave blank in the dashboard)
- Build command: blank
- Build output directory: `apps/command-center/web`

Add `ERICORE_API_ORIGIN` under Pages **Settings → Variables and Secrets** for both Preview and Production. Its value is the backend's public HTTPS origin only, such as `https://ericore-api.example.net`, without a path or trailing slash. Redeploy Pages after adding the variable.

Keep the `functions/` directory at the repository root. The routes in `functions/api/[[path]].js` and `functions/health/[[path]].js` proxy API calls to the backend. They do not expose the backend's secret values to browser JavaScript.

## Verify the deployment

After both services are deployed, these URLs on the Pages hostname must return JSON:

- `https://ericore.pages.dev/health/live` → `{"status":"live"}`
- `https://ericore.pages.dev/health/ready` → `{"status":"ready"}`
- `https://ericore.pages.dev/api/session` → JSON with a boolean `needsSetup`

Then open the landing page, create the one-time owner account, sign out, sign in, and verify that the workspace loads. Keep the API host's persistent-disk backup and restore plan current. The Pages proxy does not change the product's single-operator or dry-run limits.

## Cloudflare-only alternative

Do not run this API directly as a Worker with the existing persistence module: Workers' `node:sqlite` module is a non-functional stub. Cloudflare Containers can run the Node image, but container disks are ephemeral by default. A durable Cloudflare-only backend therefore requires a storage migration (for example to D1) or a separately designed persistence layer before it is safe for operator records.
