# Command Center API

This Node HTTP process owns the local operator API and serves `../web`. It delegates domain behavior to shared packages and the orchestration service.

The implementation currently uses local `/api/*` routes rather than the planned production API. See `src/server.js` for routes. Mutating authenticated requests use session-backed CSRF checks. Live submission routes do not exist.

Configuration is centralized in `packages/config`: `HOST`, `PORT`, `APP_URL`, `DATABASE_PATH` (`ERICORE_DB_PATH` remains a compatibility alias), `SESSION_SECRET`, and `CSRF_SECRET`. Production requires HTTPS `APP_URL`, strong secrets, and dry-run flags. Secure cookies are automatic for production/HTTPS.

`GET /health/live` checks process liveness and `GET /health/ready` checks the initialized database. Login/setup and authenticated mutations have per-process IP rate limits; mutations also validate same-origin and session CSRF. This remains a single-operator deployment foundation: the in-memory rate limits, local auth, and SQLite are not qualified for public multi-tenant service. See [`docs/deploy.md`](../../../docs/deploy.md).
