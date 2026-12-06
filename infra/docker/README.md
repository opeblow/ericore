# Single-operator dry-run container

The root `docker-compose.yml` and this multi-stage Dockerfile provide the single-host deploy path described in [`docs/deploy.md`](../../docs/deploy.md). The image installs from the npm lockfile, runs as the non-root `node` user, uses a read-only root filesystem in Compose, exposes health checks, and writes SQLite only to `/data`.

The image is not digest-pinned, signed, scanned, SBOM-attested, or independently security-reviewed. Docker was not available in the authoring environment, so build/runtime validation must be completed on a Docker host before use.
