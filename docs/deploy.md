# Deploy the single-operator dry-run workbench

This runbook deploys the current Command Center as a **single-operator, dry-run workbench**. It is not a multi-tenant service or a live Delphi submitter. The compose service publishes only on host loopback; terminate HTTPS with a reverse proxy on the same host.

## Requirements

- Linux host with Docker Engine and the Docker Compose plugin.
- A domain name pointing to the host and a TLS reverse proxy. Caddy on the host can provide automatic HTTPS.
- Outbound DNS and HTTPS access to `competition.delphi.fyi` for market metadata and `pegelonline.wsv.de` for supported gauge readings.
- A persistent Docker volume with free space for SQLite, WAL files, snapshots, and audit events.

## Configure and start

Run these commands from the repository root. Replace the example hostname with the domain that the browser will use.

```bash
cp .env.example .env
chmod 600 .env
read -r -p 'Public HTTPS origin for this deployment: ' PUBLIC_ORIGIN
case "$PUBLIC_ORIGIN" in https://*.*) ;; *) echo 'Enter the real HTTPS origin, such as https://ericore.yourdomain.com'; exit 1 ;; esac
sed -i "s|^APP_URL=.*|APP_URL=$PUBLIC_ORIGIN|" .env
sed -i "s|^SESSION_SECRET=.*|SESSION_SECRET=$(openssl rand -hex 32)|" .env
sed -i "s|^CSRF_SECRET=.*|CSRF_SECRET=$(openssl rand -hex 32)|" .env
docker compose up --build -d
docker compose ps
docker compose logs --tail=100 ericore
```

The service listens on `0.0.0.0:3000` inside the container and maps to `127.0.0.1:3000` on the host. Configure the host's HTTPS proxy to forward to `127.0.0.1:3000`. For Caddy, a minimal site block is:

```caddyfile
ericore.yourdomain.com {
    reverse_proxy 127.0.0.1:3000
}
```

Replace `ericore.yourdomain.com` in the Caddy site block with the same real host entered for `APP_URL`.

`APP_URL` must be the exact public HTTPS origin, with no path or trailing route. Production startup rejects missing or placeholder secrets, a non-HTTPS/example `APP_URL`, `DRY_RUN` other than `true`, or attempts to enable live/supervised submission.

## Verify, set up owner, and use the CLI

```bash
curl --fail https://ericore.example.org/health/live
curl --fail https://ericore.example.org/health/ready
node scripts/smoke-deploy.mjs https://ericore.example.org
docker compose exec ericore node apps/cli/src/index.js doctor
```

Open `https://ericore.example.org` and create the initial owner account. Setup is one-time; after an owner exists, `/api/setup` returns a conflict and the sign-in form is shown. Use the CLI on the host with the same database path only if the host has Node.js 22.5+ and access to the volume; otherwise run commands in the service container:

```bash
docker compose exec ericore node apps/cli/src/index.js doctor
docker compose exec ericore node apps/cli/src/index.js markets
docker compose exec ericore node apps/cli/src/index.js dry-run
```

`markets` and the PEGELONLINE adapter need outbound HTTPS. Source adapters use a fixed host and path allowlist, reject redirects and private DNS results, and bound response size and time. A market/source outage fails the corresponding operation closed.

## Local development

Node.js 22.5 or newer is required. Local defaults bind only to loopback and keep the database under `./data`.

```bash
npm ci
npm start
npm run doctor
npm test
npm run check:syntax
```

Open `http://127.0.0.1:3000` and complete owner setup. For the local CLI, use `npm run ericore -- doctor`, `npm run ericore -- markets`, or `npm run ericore -- dry-run`.

## Configuration

| Variable | Required | Meaning |
| --- | --- | --- |
| `NODE_ENV` | Compose sets `production` | Enables strict deployment validation. |
| `HOST` | Compose sets `0.0.0.0` | Container bind address. Local default is `127.0.0.1`. |
| `PORT` | Compose container port is `3000` | Host-side published port; compose maps it to container port 3000. |
| `APP_URL` | Yes in production | Public HTTPS origin; drives origin checks and Secure cookie flags. |
| `DATABASE_PATH` | No | SQLite file path; compose uses `/data/ericore.sqlite`. |
| `SESSION_SECRET` | Yes in production | At least 32 non-placeholder characters; generate a fresh random value. |
| `CSRF_SECRET` | Yes in production | At least 32 non-placeholder characters; generate independently. |
| `DRY_RUN` | Must be `true` in production | Runtime refuses startup otherwise. |
| `SUPERVISED_LIVE` | Must not be `true` | Runtime refuses startup if enabled. |
| `LIVE_SUBMIT_ENABLED` | Must not be `true` | Runtime refuses startup if enabled; submitter remains unimplemented. |

Do not add a Delphi API key. The current application has no live submit route and does not need that credential.

## Persistence and backup

SQLite and its WAL files live in the named `ericore-data` volume mounted at `/data`. The database schema is applied on process startup. Back up with a SQLite-consistent backup process; do not copy the database file while the service is writing. A simple maintenance-window archive is:

```bash
CONTAINER="$(docker compose ps -q ericore)"
VOLUME="$(docker inspect "$CONTAINER" --format '{{ range .Mounts }}{{ if eq .Destination "/data" }}{{ .Name }}{{ end }}{{ end }}')"
docker compose stop ericore
mkdir -p backups
docker run --rm -v "${VOLUME}:/data:ro" -v "$PWD/backups:/backup" alpine:3.20 \
  tar -czf /backup/ericore-data-$(date -u +%Y%m%dT%H%M%SZ).tar.gz -C /data .
docker compose start ericore
```

Test restoration to a separate volume before relying on a backup. The project does not currently automate backup scheduling or prove restore readiness.

## Troubleshooting

- **Container exits before startup:** check `docker compose logs ericore`; production secrets and safety flags are validated before listen.
- **Health is not ready:** inspect container logs and volume permissions. The readiness response deliberately omits database paths.
- **Login/CSRF fails behind proxy:** set `APP_URL` to the exact browser HTTPS origin, preserve the `Host` header, and proxy to the same-origin API and static app.
- **Cookie not retained:** use HTTPS at the browser and ensure the proxy URL matches `APP_URL`; production cookies are Secure, HttpOnly, and SameSite=Strict.
- **Market or evidence fetch fails:** check outbound DNS/HTTPS, upstream availability, and use only the registered adapter's permitted URL path.
- **Database is read-only:** the compose named volume must be writable by the non-root `node` user. Do not make the container root filesystem writable to work around a volume ownership problem.

## Scope and limitations

- Single operator/workspace, local authentication, and SQLite only.
- Local approval changes a local candidate state. It does not submit evidence to Delphi.
- Live submission, autonomous mode, real-money paths, multi-tenant isolation, hosted MFA, external audit archive, scheduled backups, and production SLOs are not implemented.
- The workbench has basic in-memory IP rate limits for login/setup and mutations. These limits reset on restart and are not a substitute for a production edge/WAF or multi-instance rate limiter.
- Docker Compose build/runtime must be validated on a host with Docker; Docker was unavailable in the authoring environment for this pass.
- Do not expose the container directly to the public network. Keep it behind HTTPS termination and an operator-controlled firewall.
