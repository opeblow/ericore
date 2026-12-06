# Command Center API

This Node HTTP process owns the local operator API and serves `../web`. It delegates domain behavior to shared packages and the orchestration service.

The implementation currently uses local `/api/*` routes rather than the planned production API. See `src/server.js` for routes. Mutating authenticated requests use session-backed CSRF checks. Live submission routes do not exist.

Configuration: `HOST` (default `127.0.0.1`), `PORT` (default `3000`), `ERICORE_DB_PATH`, and `ERICORE_SECURE_COOKIE=true` behind HTTPS.

Before network deployment add rate limiting, origin policy, structured redacted logs, versioned schemas, authz review, and production health/readiness probes.
